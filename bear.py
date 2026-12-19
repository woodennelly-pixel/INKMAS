"""Build Mallow, the original winter bear, as a self-contained VRM 1.0."""
import json, math, struct
from pathlib import Path

nodes, bones, meshes, materials = [], {}, [], []
colors = dict(cream='fff1d6', white='fffdf1', ruby='ca203e', berry='88132f',
              mint='08776d', gold='ffb83a', cocoa='381d26', pink='fa9786', boot='532838')
for name, rgb in colors.items():
    linear = [(v / 255) ** 2.2 for v in bytes.fromhex(rgb)]
    materials.append(dict(name=name,pbrMetallicRoughness=dict(
        baseColorFactor=linear+[1],metallicFactor=0,roughnessFactor=.82)))
    meshes.append(dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=0),
        indices=1,material=len(meshes))]))

def group(parent,name,x=0,y=0,z=0,bone=False):
    i=len(nodes)
    nodes.append(dict(name=name,translation=[x,y,z]))
    if parent is not None:
        nodes[parent].setdefault('children',[]).append(i)
    if bone:
        bones[name]=dict(node=i)
    return i

def joint(parent,name,x=0,y=0,z=0):
    return group(parent,name,x,y,z,True)

def oval(parent,color,x,y,z,w,h,d,name=None,angle=0):
    i=group(parent,name or 'Wool'+str(len(nodes)),x,y,z)
    nodes[i].update(mesh=list(colors).index(color),scale=[w,h,d])
    if angle:
        nodes[i]['rotation']=[0,0,math.sin(angle/2),math.cos(angle/2)]
    return i

root=group(None,'MallowWinterBear')
hips=joint(root,'hips',0,.49)
spine=joint(hips,'spine',0,.105)
chest=joint(spine,'chest',0,.175)
neck=joint(chest,'neck',0,.108)
head=joint(neck,'head',0,.085)
oval(hips,'cream',0,.025,0,.18,.14,.148)
oval(spine,'mint',0,.032,0,.196,.236,.164)
oval(spine,'white',0,-.084,0,.191,.044,.157)
for i in range(3):
    oval(spine,'gold',0,-.026+i*.068,.157,.022,.022,.015)
oval(neck,'ruby',0,-.038,.008,.235,.081,.194)
oval(neck,'berry',-.106,-.15,.15,.059,.14,.036,angle=-.31)
oval(neck,'gold',-.136,-.242,.154,.058,.016,.038,angle=-.31)
oval(neck,'ruby',-.066,-.065,.174,.074,.066,.049)
oval(head,'cream',0,.165,0,.344,.29,.275)
oval(head,'white',0,.105,.247,.134,.091,.045)
oval(head,'cocoa',0,.149,.29,.046,.031,.019)
oval(head,'cocoa',0,.087,.292,.044,.011,.009,'Mouth_Joe')
oval(head,'ruby',0,.376,-.024,.295,.166,.238,'Hair_Hat')
oval(head,'berry',0,.345,-.005,.324,.065,.258)
oval(head,'ruby',.079,.478,-.044,.18,.085,.151,angle=-.18)
oval(head,'white',.231,.479,.016,.087,.087,.087)
for i in range(-4,5):
    a=i*.28
    oval(head,'cream',.322*math.sin(a),.35,.255*math.cos(a),.019,.035,.016,angle=.3)
for side,j in [('left',1),('right',-1)]:
    suffix=side[0].upper()
    oval(head,'cream',j*.291,.311,-.016,.107,.105,.078)
    oval(head,'pink',j*.305,.311,.042,.057,.059,.025)
    oval(head,'pink',j*.208,.114,.214,.052,.025,.014)
    eye=group(head,'BearEye'+suffix,j*.137,.187,.252)
    oval(eye,'cocoa',0,0,0,.032,.046,.02)
    oval(eye,'white',-.008,.015,.018,.009,.01,.005)
    oval(head,'cocoa',j*.14,.261,.228,.036,.009,.011,'Head_Eyeblow_'+suffix,angle=j*-.12)
    oval(head,'cocoa',j*.045,.094,.291,.028,.009,.008,'Mouth_Corner_'+suffix,angle=j*.34)
    shoulder=joint(chest,side+'Shoulder',j*.082,.011)
    upper=joint(shoulder,side+'UpperArm',j*.081)
    elbow=joint(upper,side+'LowerArm',j*.203)
    hand=joint(elbow,side+'Hand',j*.199)
    oval(upper,'mint',j*.091,0,0,.159,.078,.077)
    oval(elbow,'mint',j*.086,0,0,.15,.067,.066)
    oval(elbow,'white',j*.168,0,0,.045,.076,.077)
    oval(hand,'ruby',j*.055,0,0,.099,.067,.069)
    oval(hand,'ruby',j*.041,-.025,.056,.05,.039,.04)
    leg=joint(hips,side+'UpperLeg',j*.098)
    knee=joint(leg,side+'LowerLeg',0,-.2)
    foot=joint(knee,side+'Foot',0,-.2)
    joint(foot,side+'Toes',0,-.04,.112)
    oval(leg,'cream',0,-.095,0,.086,.158,.09)
    oval(knee,'cream',0,-.085,0,.076,.142,.08)
    oval(knee,'berry',0,-.157,0,.09,.087,.092)
    oval(knee,'ruby',0,-.115,0,.097,.04,.1)
    oval(foot,'boot',0,-.014,.036,.099,.077,.144)

# Reuse one sphere across all the parts of the toy.
points,indices=[],[]
for i in range(17):
    a=math.pi*i/16
    for j in range(24):
        b=math.pi*j/12
        points.extend([math.sin(a)*math.cos(b),math.cos(a),math.sin(a)*math.sin(b)])
        if i<16:
            k=24*i+j
            t=24*i+(j+1)%24
            indices.extend([k,t,k+24,t,t+24,k+24])
verts=struct.pack('<%df'%len(points),*points)
faces=struct.pack('<%dH'%len(indices),*indices)
binary=verts+faces
meta=dict(name='Mallow',version='1.0',authors=['woodennelly-pixel'],
          licenseUrl='https://vrm.dev/licenses/1.0/',avatarPermission='everyone',allowRedistribution=True)
vrm=dict(specVersion='1.0',meta=meta,humanoid=dict(humanBones=bones))
asset=dict(asset=dict(version='2.0'),extensionsUsed=['VRMC_vrm'],extensions=dict(VRMC_vrm=vrm),
    scene=0,scenes=[dict(nodes=[root])],nodes=nodes,meshes=meshes,materials=materials,
    buffers=[dict(byteLength=len(binary))],bufferViews=[dict(buffer=0,byteLength=len(verts)),
        dict(buffer=0,byteOffset=len(verts),byteLength=len(faces))],
    accessors=[dict(bufferView=0,componentType=5126,count=len(points)//3,type='VEC3',min=[-1]*3,max=[1]*3),
        dict(bufferView=1,componentType=5123,count=len(indices),type='SCALAR')])
raw=json.dumps(asset,separators=(',',':')).encode()
raw+=b' '*(-len(raw)%4)
Path('docs/model.vrm').write_bytes(struct.pack('<4sIII4s',b'glTF',2,12+16+len(raw)+len(binary),len(raw),b'JSON')+raw+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
