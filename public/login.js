const statusEl = document.getElementById('status');

const token = localStorage.getItem('token');
const user = localStorage.getItem('user');

if (token && user) {
  console.log("Already logged in");
}

function setStatus(message) {
  if (statusEl) {
    statusEl.textContent = message;
  }
}

const form = document.getElementById("loginForm");

if (form) {

  form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const payload = Object.fromEntries(
      new FormData(form).entries()
    );

    try {

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setStatus("Login successful. Redirecting...");

      setTimeout(() => {
        window.location.href = "/";
      }, 1000);

    } catch (error) {

      setStatus("Login error: " + error.message);

    }

  });

}