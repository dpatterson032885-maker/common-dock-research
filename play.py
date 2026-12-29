"""Launch just the local static arcade. Requires Python 3.8+."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import webbrowser

def main():
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--no-browser", action="store_true")
    args = options.parse_args()
    assets = Path(__file__).resolve().parent / "dist" / "client"
    serve = partial(SimpleHTTPRequestHandler, directory=str(assets))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 8963), serve)
    except OSError:
        raise SystemExit("Port 8963 is in use. Close the other arcade window and try again.")
    with server:
        url = "http://127.0.0.1:8963/"
        print("Project 963 Arcade  |  " + url, flush=True)
        print("Leave this window open while playing. Press Ctrl+C to stop.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Arcade closed.")

if __name__ == "__main__":
    main()
