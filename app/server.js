const http = require("http");

const server = http.createServer((req, res) => {
    if (req.url === "/health") {
        res.writeHead(200, { "Content-Type": "text/plain" });
        return res.end("OK");
    }

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h1>DevSecOps Security Demo</h1><p>Application is running.</p>");
});

server.listen(3000, "0.0.0.0", () => {
    console.log("Server running on port 3000");
});
