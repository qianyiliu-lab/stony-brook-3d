from reference import *
batch({'drake-reference.jpg':'https://birdwatchorgua.s3.amazonaws.com/2hc7qzkn5lfy2hczv1mti4k7lx73','pair-reference.jpg':'https://pernatidruzi.org.ua/pictures/krygen/opys.jpg','goose-reference.html':'https://www.allaboutbirds.org/guide/Canada_Goose/id','mallard-reference.html':'https://www.allaboutbirds.org/guide/Mallard/id/'})
for it in ['mallard','goose']:
 p=cache/(it+'-reference.html')
 if p.exists():
    ref=Read(p.name)
    print([(i,a[:90],d[:45]) for i,(t,a,d) in enumerate(ref.refs) if t=='img' and 'macaulay' in a][:5])
