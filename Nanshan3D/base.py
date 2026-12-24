import shapely as s,pickle,numpy as np
from shapely.geometry import *
from shapely.ops import polygonize,unary_union
A,B=pickle.load(open('raw','rb'))
bd=s.Polygon(s.line_merge(s.MultiLineString([p for i,t,p in A if i in B[0]]))).buffer(0)
clip=box(113.85,22.435,114.04,22.656)
landparts=list(polygonize(unary_union([clip.boundary,bd.boundary]+[LineString(p) for i,t,p in A if t.get('natural')=='coastline'])))
land=max((p for p in landparts if bd.contains(p.representative_point()) and clip.contains(p.representative_point())),key=lambda p:p.area)
if __name__=='__main__':
 print([(p.bounds,p.area*11000) for p in sorted(landparts,key=lambda p:-p.area)[:10]])
 print('mainland',land.bounds,land.area*11000)
 print([(i,t.get('name'),t.get('height'),p[0])for i,t,p in A if '华润' in t.get('name','') or '腾讯' in t.get('name','')][:25])
 print([(i,t['name'],p[0]) for i,t,p in A if t.get('name') in ('海上世界','深圳大学','深圳湾体育中心','春茧','南头古城','深圳湾公园','深圳湾万象城','深圳人才公园')][:20])
