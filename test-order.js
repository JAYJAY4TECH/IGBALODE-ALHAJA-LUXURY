const http = require("http");
function post(path, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: "localhost", port: 3245, path, method: "POST", headers: { "Content-Type": "application/json" } },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve({ status: res.statusCode, body: data }));
      }
    );
    req.on("error", reject);
    req.write(JSON.stringify(body));
    req.end();
  });
}
async function run() {
  const res = await post("/api/orders", {
    customer: {
      fullName: "Test Buyer",
      phone: "08012345678",
      email: "buyer@example.com",
      state: "Lagos",
      city: "Ikeja",
      address: "123 Test Street",
    },
    items: [{ name: "Test Item", price: 5000, qty: 1 }],
    subtotal: 5000,
    delivery: 0,
    total: 5000,
    payment: "banktransfer",
  });
  console.log("STATUS:", res.status);
  console.log("BODY:", res.body);
}
run().catch((e) => console.error("ERR", e));
