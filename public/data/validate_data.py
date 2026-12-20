"""Run from package: python validate_data.py. Structural audit, not academic certification."""
import json, pathlib, collections, math
root=pathlib.Path(__file__).resolve().parent
files=[p for p in root.glob('*.json') if p.name!='validation_summary.json']
data={p.stem:json.loads(p.read_text(encoding='utf8')) for p in files}
items=[x for arr in data.values() if isinstance(arr,list) for x in arr]
ids=[x['id'] for x in items]
assert len(ids)==len(set(ids)), [i for i,n in collections.Counter(ids).items() if n>1]
ids=set(ids);sources={x['id'] for x in data['sources']};mistakes={x['id'] for x in data['personal_mistakes']}
for x in items:
    for ref in x.get('sources',[]):assert ref['source_id'] in sources,(x['id'],ref)
    for m in x.get('mistake_ids',[]):assert m in mistakes,(x['id'],m)
    for field in ['formula_id','circuit_id','state_id','waveform_id']:
        if field in x:assert x[field] in ids,(x['id'],field,x[field])
    for i in x.get('waveform_ids',[]):assert i in ids,(x['id'],i)
    if x.get('options'):
        assert x['answer'] in x['options']
        assert len(x['options'])==len(set(x['options'])),x['id']
for c in data['circuits']:
    assert len(set(x['id'] for x in c['components']))==len(c['components'])
    for x in c['components']:assert all(n in c['nodes'] for n in x['terminals'])
    for x in c['outputs'].values():assert all(n in c['nodes'] for n in x)
for s in data['waveform_samples']:
    assert all(len(v['values'])==len(s['axis']['values']) for v in s['signals'].values())
    assert all(math.isfinite(z) for v in s['signals'].values() for z in v['values'])
assert len([x for x in data['theory_questions'] if 'original_number' in x])==100
assert len([x for x in data['source_exercises'] if 'original_number' in x])==100
print('PASS: '+str(len(files))+' JSON files, '+str(len(ids))+' globally unique IDs, all explicit references resolve, 100+100 original bank entries.')
