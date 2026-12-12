"""Convert the pinned public prompts.chat corpus into data only, never instructions."""
import csv, json, hashlib, statistics, pathlib, urllib.request
csv.field_size_limit(20000000)
source="https://raw.githubusercontent.com/f/awesome-chatgpt-prompts/38fd8a9bf209f16a90cfe988a0e1905a2d0cf110/prompts.csv"
root=pathlib.Path("work")
root.mkdir(exist_ok=True)
path=root/"prompts.csv"
if not path.exists():
    path.write_bytes(urllib.request.urlopen(source,timeout=60).read())
assert hashlib.sha256(path.read_bytes()).hexdigest()=="9b4198d07bd5820e7e775c5d779b14ec673b14a93f399449e2bc577a7efd30d0"
with path.open(encoding="utf-8") as file:
    records=[dict(id=f'{i:032x}',title=r['act'],body=r['prompt'],kind="prompt",tags=["Coding" if r["for_devs"]=="TRUE" else "General"],updated=1780000000000-i, favorite=i%12==0,trashed=False)
             for i,r in enumerate(csv.DictReader(file)) if r["prompt"]]
sizes=sorted(len(r["body"].encode()) for r in records)
print(len(records),"rows. Bytes median/p95/max",statistics.median(sizes),sizes[int(.95*len(sizes))],max(sizes))
(root/"corpus.json").write_text(json.dumps(records,ensure_ascii=False))
