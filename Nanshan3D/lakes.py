import osmium as o,pickle
rels=[]
for r in o.FileProcessor('gd.osm.pbf',o.osm.RELATION):
 if r.id in (2936795,3290940):
  if r.tags.get('natural')=='water' or r.tags.get('water') or r.tags.get('landuse')=='reservoir':
   print(r.id,r.tags,flush=True)
   rels.append((r.id,dict(r.tags),[m.ref for m in r.members if m.type=='w' and m.role!='inner']))
a,b=pickle.load(open('raw','rb'));ways={x[0] for x in a}
allid=set(m for i,t,members in rels for m in members)
print(len(ways&allid),len(allid),flush=True)
if allid-ways:
 for w in o.FileProcessor('gd.osm.pbf',o.osm.WAY|o.osm.NODE).with_locations('flex_mem').with_filter(o.filter.EntityFilter(o.osm.WAY)):
  if w.id in allid:a.append([w.id,dict(w.tags),[(n.lon,n.lat) for n in w.nodes if n.location.valid()]])
pickle.dump((rels,{i:p for i,t,p in a if i in allid}),open('ponds','wb'))
