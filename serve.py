#!/usr/bin/env python3
"""Serve the app with no-cache headers so every reload gets fresh code."""
import http.server, functools, os

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()
    def log_message(self, *a): pass

os.chdir('/AI/agents/workspaces/tyt-bio-live')
http.server.ThreadingHTTPServer(('0.0.0.0', 8642), NoCache).serve_forever()
