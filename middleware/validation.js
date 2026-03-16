const { validationResult } = require('express-validator');

const validate = (chains) => async (req, res, next) => {
  await Promise.all(chains.map((chain) => chain.run(req)));

  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    code: 'VALIDATION_ERROR',
    message: 'Invalid request payload.',
    details: result.array().map((error) => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value,
    })),
  });
};

module.exports = { validate };
