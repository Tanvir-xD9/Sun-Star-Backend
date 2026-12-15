// Startup file for cPanel "Setup Node.js App" (Phusion Passenger).
// Passenger loads startup files with require(), and server.js is an ES module,
// so this small CommonJS file loads it instead.
import("./server.js");
