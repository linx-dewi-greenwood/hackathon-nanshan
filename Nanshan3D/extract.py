import osmium as o,pickle
src='gd.osm.pbf'
print(o.io.Reader(src).header().get('osmosis_replication_timestamp'),flush=True)
rels=[]
for r in o.FileProcessor(src,o.osm.RELATION):
 if r.tags.get("name") in ["南山区","南山區","深圳市南山区"] and "boundary" in r.tags:
  print(r.tags,r.id,flush=True);rels.append([m.ref for m in r.members if m.type=='w' and m.role=='outer'])
ids=set(sum(rels,[]));features=[]
for w in o.FileProcessor(src,o.osm.WAY|o.osm.NODE).with_locations('flex_mem').with_filter(o.filter.EntityFilter(o.osm.WAY)):
 if not w.nodes:continue
 n=w.nodes[0]
 if not(n.location.valid() and 113.82<n.lon<114.08 and 22.41<n.lat<22.68) and not w.id in ids: continue
 if w.id not in ids and not any(k in w.tags for k in ('highway','building','natural','landuse','waterway','leisure','railway','bridge','building:part')):continue
 xy=[(n.lon,n.lat) for n in w.nodes if n.location.valid()]
 if len(xy)>1:features.append([w.id,dict(w.tags),xy])
print(len(features),flush=True);pickle.dump((features,rels),open('raw','wb'))
