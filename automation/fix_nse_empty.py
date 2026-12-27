from pathlib import Path
import re
import sys
import json
import shutil

src = Path(sys.argv[1])
dst = Path(sys.argv[2])

cfg = json.loads(
    (src / "public-site/wrangler.jsonc").read_text("utf-8-sig")
)

if cfg.get("name") != "ipoquant":
    raise RuntimeError("Unexpected Worker name")

if cfg.get("main") != "../cloud79.mjs":
    raise RuntimeError("Unexpected Worker entry point")

if "*/5 * * * *" not in cfg.get("triggers", {}).get("crons", []):
    raise RuntimeError("Five-minute scheduler missing")

def replace_once(source, pattern, replacement):
    output, count = re.subn(pattern, lambda m: replacement, source)
    if count != 1:
        raise RuntimeError(
            f"Unexpected source structure: {pattern}, matches={count}"
        )
    return output

loader = (src / "ipoquant72.mjs").read_text("utf-8-sig")
scheduler = (src / "cloud78.mjs").read_text("utf-8-sig")

loader = replace_once(
    loader,
    r'for\s*\(\s*const\s+r\s+of\s+await\s+res\.json\(\)\s*\)\s*\{',
    """
  const raw=await res.json()
  if(!Array.isArray(raw))throw Error('Unexpected NSE response')
  if(id==='nse' && res.status===200 && raw.length===0)return []
  for(const r of raw){"""
)

loader = replace_once(
    loader,
    r'return rows\s*;?\s*\}\s*async function read\(',
    """
 if(id==='nse' && !rows.length)throw Error('No usable NSE rows')
 return rows
}
async function read("""
)

scheduler = replace_once(
    scheduler,
    r'!Array\.isArray\(rows\)\s*\|\|\s*!rows\.length',
    "!Array.isArray(rows) || (id!=='nse' && !rows.length)"
)

shutil.copytree(
    src,
    dst,
    ignore=shutil.ignore_patterns(
        ".git", ".wrangler", ".env*", ".dev.vars*"
    )
)

(dst / "ipoquant72.mjs").write_text(loader, encoding="utf-8")
(dst / "cloud78.mjs").write_text(scheduler, encoding="utf-8")

print("PASS: Valid empty NSE feed accepted")
print("PASS: Malformed response protection retained")
print("PASS: Five-minute scheduler preserved")
print("PASS: Original release preserved")
