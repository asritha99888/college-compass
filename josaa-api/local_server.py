
from http.server import HTTPServer
from api.cutoffs import handler

HOST = "127.0.0.1"
PORT = 8000

server = HTTPServer((HOST, PORT), handler)

print(f"JoSAA API running at http://{HOST}:{PORT}")
print("Press Ctrl+C to stop the server.")

try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nStopping JoSAA API...")
    server.server_close()
