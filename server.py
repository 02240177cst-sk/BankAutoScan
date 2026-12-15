# """
# AutoScan test server: stores registered applicants in a SQLite file on this computer.

# Run it with:   python server.py        (no packages to install)
# Open in a browser:   http://localhost:8000     to see the saved applicants.
# """
# import base64
# import html
# import json
# import os
# import re
# import sqlite3
# from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# DB_FILE = "autoscan_server.db"
# SIGNATURE_DIR = "signatures"      # signature photos are saved here as .jpg files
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
#     os.makedirs(SIGNATURE_DIR, exist_ok=True)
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
#             fields_json       TEXT NOT NULL,      -- every field of the 4 pages
#             created_at        TEXT DEFAULT CURRENT_TIMESTAMP,
#             updated_at        TEXT DEFAULT CURRENT_TIMESTAMP
#         )
#     """)
#     # Columns added later (page 4): add them if this database was made by an older version.
#     have = {r["name"] for r in run("PRAGMA table_info(applicants)")}
#     for col in ("customer_name", "sign_date", "signature_file"):
#         if col not in have:
#             run(f"ALTER TABLE applicants ADD COLUMN {col} TEXT")


# def safe_name(form_id):
#     return re.sub(r"[^A-Za-z0-9_-]", "_", str(form_id))[:60]


# def save_signature(form_id, b64):
#     """Saves the signature page photo; returns the file name, or None if there is no photo."""
#     if not b64:
#         return None
#     if "," in b64[:100]:                      # tolerate a "data:image/jpeg;base64," prefix
#         b64 = b64.split(",", 1)[1]
#     raw = base64.b64decode(b64)
#     if len(raw) > 15 * 1024 * 1024:
#         raise ValueError("signature photo is too large")
#     name = safe_name(form_id) + ".jpg"
#     with open(os.path.join(SIGNATURE_DIR, name), "wb") as fh:
#         fh.write(raw)
#     return name


# def save_applicant(d):
#     f = d.get("fields") or {}
#     sig_file = save_signature(d["formId"], d.get("signatureImage"))
#     run("""
#         INSERT INTO applicants (form_id, status, full_name, cid, dob, phone, email,
#                                 account_name, account_type, mode_of_operation,
#                                 confidence, fields_json, customer_name, sign_date, signature_file)
#         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
#         ON CONFLICT(form_id) DO UPDATE SET
#             status = excluded.status, full_name = excluded.full_name, cid = excluded.cid,
#             dob = excluded.dob, phone = excluded.phone, email = excluded.email,
#             account_name = excluded.account_name, account_type = excluded.account_type,
#             mode_of_operation = excluded.mode_of_operation, confidence = excluded.confidence,
#             fields_json = excluded.fields_json, customer_name = excluded.customer_name,
#             sign_date = excluded.sign_date,
#             signature_file = COALESCE(excluded.signature_file, applicants.signature_file),
#             updated_at = CURRENT_TIMESTAMP
#     """, (
#         str(d["formId"]), d.get("status", "registered"),
#         f.get("fullName"), f.get("cid"), f.get("dob"), f.get("phone"), f.get("email"),
#         f.get("accName"), f.get("accountType"), f.get("modeOfOperation"),
#         d.get("confidence", 0), json.dumps(f),
#         f.get("declName"), f.get("declDate"), sig_file,
#     ))


# class Handler(BaseHTTPRequestHandler):
#     def send(self, code, body, ctype="application/json"):
#         data = body if isinstance(body, bytes) else body.encode("utf-8")
#         self.send_response(code)
#         self.send_header("Content-Type", ctype if isinstance(body, bytes) else ctype + "; charset=utf-8")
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
#         if self.path.startswith("/signature/"):
#             name = safe_name(self.path.split("/signature/", 1)[1]) + ".jpg"
#             path = os.path.join(SIGNATURE_DIR, name)
#             if not os.path.exists(path):
#                 return self.send(404, '{"error": "no signature"}')
#             with open(path, "rb") as fh:
#                 return self.send(200, fh.read(), "image/jpeg")
#         if self.path in ("/", "/index.html"):
#             rows = run("""SELECT form_id, status, full_name, cid, phone, account_type,
#                                  mode_of_operation, customer_name, sign_date, signature_file, updated_at
#                           FROM applicants ORDER BY updated_at DESC""")
#             head = ["Form ID", "Status", "Full name", "CID", "Phone", "Account type", "Mode",
#                     "Customer (p4)", "Sign date", "Signature", "Updated"]
#             def cells(r):
#                 out = []
#                 for i, v in enumerate(r):
#                     if i == 9:   # signature_file -> thumbnail that opens the full photo
#                         out.append(f'<td><a href="/signature/{html.escape(r[0])}" target="_blank">'
#                                    f'<img src="/signature/{html.escape(r[0])}" height="60"></a></td>' if v else "<td></td>")
#                     else:
#                         out.append(f"<td>{html.escape(str(v or ''))}</td>")
#                 return "<tr>" + "".join(out) + "</tr>"
#             trs = "".join(cells(r) for r in rows)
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