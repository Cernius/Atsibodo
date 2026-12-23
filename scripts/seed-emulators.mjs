const email = process.argv[2] ?? "as@atsibodo.lt";
const password = process.argv[3] ?? "atsibodo123";

const response = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ email, password, returnSecureToken: true }),
});
const body = await response.json();
if (!response.ok && body.error?.message !== "EMAIL_EXISTS") throw new Error(JSON.stringify(body));
console.log(`Emulator user ready: ${email} / ${password}`);
