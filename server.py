# """
# AutoScan test server: stores registered applicants in a SQLite file on this computer.

# Run it with:   python server.py        (no packages to install)
# Open in a browser:   http://localhost:8000     to see the saved applicants.
# """
# import html
# import json
# import sqlite3
# from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# DB_FILE = "autoscan_server.db"
# PORT = 8000


# def run(sql, params=()):
#     con = sqlite3.connect(DB_FILE)
#     con.row_factory = sqlite3.Row
#     try:
#         rows = con.execute(sql, params).fetchall()
#         con.commit()
#         return rows
#     finally:
#         con.close()


# def init_db():
#     run("""
#         CREATE TABLE IF NOT EXISTS applicants (
#             form_id           TEXT PRIMARY KEY,   -- the customer's 11-digit CID
#             status            TEXT NOT NULL,
#             full_name         TEXT,
#             cid               TEXT,
#             dob               TEXT,
#             phone             TEXT,
#             email             TEXT,
#             account_name      TEXT,
#             account_type      TEXT,
#             mode_of_operation TEXT,
#             confidence        REAL,
#             fields_json       TEXT NOT NULL,      -- every field of the 3 pages
#             created_at        TEXT DEFAULT CURRENT_TIMESTAMP,
#             updated_at        TEXT DEFAULT CURRENT_TIMESTAMP
#         )
#     """)


# def save_applicant(d):
#     f = d.get("fields") or {}
#     run("""
#         INSERT INTO applicants (form_id, status, full_name, cid, dob, phone, email,
#                                 account_name, account_type, mode_of_operation,
#                                 confidence, fields_json)
#         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
#         ON CONFLICT(form_id) DO UPDATE SET
#             status = excluded.status, full_name = excluded.full_name, cid = excluded.cid,
#             dob = excluded.dob, phone = excluded.phone, email = excluded.email,
#             account_name = excluded.account_name, account_type = excluded.account_type,
#             mode_of_operation = excluded.mode_of_operation, confidence = excluded.confidence,
#             fields_json = excluded.fields_json, updated_at = CURRENT_TIMESTAMP
#     """, (
#         str(d["formId"]), d.get("status", "registered"),
#         f.get("fullName"), f.get("cid"), f.get("dob"), f.get("phone"), f.get("email"),
#         f.get("accName"), f.get("accountType"), f.get("modeOfOperation"),
#         d.get("confidence", 0), json.dumps(f),
#     ))


# class Handler(BaseHTTPRequestHandler):
#     def send(self, code, body, ctype="application/json"):
#         data = body.encode("utf-8")
#         self.send_response(code)
#         self.send_header("Content-Type", ctype + "; charset=utf-8")
#         self.send_header("Content-Length", str(len(data)))
#         self.end_headers()
#         self.wfile.write(data)

#     def do_GET(self):
#         if self.path == "/health":
#             return self.send(200, '{"ok": true}')
#         if self.path == "/forms":
#             rows = run("SELECT * FROM applicants ORDER BY updated_at DESC")
#             out = []
#             for r in rows:
#                 item = dict(r)
#                 item["fields"] = json.loads(item.pop("fields_json"))
#                 out.append(item)
#             return self.send(200, json.dumps(out))
#         if self.path in ("/", "/index.html"):
#             rows = run("""SELECT form_id, status, full_name, cid, phone, account_type,
#                                  mode_of_operation, updated_at
#                           FROM applicants ORDER BY updated_at DESC""")
#             head = ["CID / form ID", "Status", "Full name", "CID", "Phone",
#                     "Account type", "Mode", "Updated"]
#             trs = "".join(
#                 "<tr>" + "".join(f"<td>{html.escape(str(v or ''))}</td>" for v in r) + "</tr>"
#                 for r in rows)
#             page = f"""<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="5">
# <title>AutoScan applicants</title>
# <style>body{{font-family:Arial;margin:24px}}table{{border-collapse:collapse}}
# td,th{{border:1px solid #ccc;padding:6px 10px;text-align:left}}th{{background:#14614B;color:#fff}}</style>
# <h2>AutoScan applicants ({len(rows)})</h2>
# <table><tr>{''.join(f'<th>{h}</th>' for h in head)}</tr>{trs}</table>"""
#             return self.send(200, page, "text/html")
#         self.send(404, '{"error": "not found"}')

#     def do_POST(self):
#         if self.path != "/forms":
#             return self.send(404, '{"error": "not found"}')
#         try:
#             length = int(self.headers.get("Content-Length", 0))
#             d = json.loads(self.rfile.read(length) or b"{}")
#             if not d.get("formId") or not isinstance(d.get("fields"), dict):
#                 return self.send(400, '{"error": "formId and fields are required"}')
#             save_applicant(d)
#             print("saved", d["formId"], (d["fields"] or {}).get("fullName"))
#             self.send(200, '{"ok": true}')
#         except Exception as e:   # keep the server running whatever the phone sends
#             print("error:", e)
#             self.send(500, json.dumps({"error": str(e)}))


# if __name__ == "__main__":
#     init_db()
#     print(f"AutoScan server running. Open http://localhost:{PORT} in a browser.")
#     print("In the app's Settings use  http://<this computer's IP>:%d" % PORT)
#     ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()