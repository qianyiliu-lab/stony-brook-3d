
  // Keep the independent campus navigation rules outside this footprint.
  // The field, SW vehicle passage and lower walk have different elevations.
  function bindAccess(){
    const existing=D.quadWalk,oldFloor=D.quadY;
    const outside=(x,z)=>abs(x-cx)>122||abs(z-cz)>123;
    const segments=new Map();
    const cell=(x,z)=>x*1000+z,bin=x=>floor(x/12);
    for(const [u,v,x,z] of fieldBarriers){
       const a=world(u,v),b=world(x,z),dx=b[0]-a[0],dz=b[1]-a[1],len2=max(dx*dx+dz*dz,.000001);
       for(let i=bin(min(a[0],b[0])-.4);i<=bin(max(a[0],b[0])+.4);i++){
          for(let j=bin(min(a[1],b[1])-.4);j<=bin(max(a[1],b[1])+.4);j++){
             const k=cell(i,j);
             if(!segments.has(k))segments.set(k,[]);
             segments.get(k).push([a[0],a[1],dx,dz,len2])
          }
       }
    }
    const nearPortal=(u,v)=>v>84.97&&v<92.85&&portalSet.some(([x,k])=>abs(x-u)<k-.353);
    const hitPier=(u,v)=>{
       if(u>58.964&&u<69.821&&abs(v)<19.946)return true;
       if(u>59.311&&u<70.33&&abs(v)>19.34&&abs(v)<25.427)return true;
       if(u>48.505&&u<53.887&&abs(v)<39.83){
          if(sideRuns.slice(1,-1).some(z=>abs(v-z)<1.751))return true
       }
       if(u>50.28&&u<60.286&&abs(v)<39.861){
          const piers=[-35.065,-27.2796,-18.4404,-12.0396,-3.2004,3.2004,12.0396,18.4404,27.2796,35.065];
          if(piers.some(z=>abs(v-z)<.716)&&(abs(u-51.558)<1.188||abs(u-59.46)<.752))return true
       }
       return false
    };
    function lowerFloor(u,v,d){
       if(d<.294)return false;
       const x=abs(u),z=abs(v);
       let a=Infinity;
       if(z<49)a=min(...sideRuns.map(i=>abs(v-i)));
       else if(x<31.14){
          const runs=v>0?[-30.48,0,30.48]:sideRuns.slice(1,-1);
          a=min(...runs.map(i=>abs(u-i)))
       }else if(u>0||v<0)a=abs(x-z+23.8)*diag;
       // Stand clear of each handrail and the ends of the benches.
       if(a<.242||a>.609)return false;
       const row=d/.768,i=floor(row);
       if(i>=9)return apron;
       const y=.875+.354*i,count=i<8?2:3,r=i<8?.354:apron-y;
       return y+.009+r*floor(count*(row-i))/count
    }
    // At the SW bridge and the east tier two or more elevations can
    // coincide. Offer only the surface adjacent to the visitor's feet.
    // A null id leaves these routes outdoors. No public-room entry, lights
    // or visibility box is added to the shared interior registry.
    if(D.rooms?.at){
      const before=D.rooms.at,deck={solid:()=>false};
      D.rooms.at=function(x,z,y){
         const hit=before.apply(this,arguments);
         if(hit||!Number.isFinite(y)||outside(x,z)||y<base+3.69)return hit;
         const [u,v]=local(x,z),feet=y-base;
         const w=(v-u-91.96)*diag,h=abs((v+u-23.8)*diag);
         let top=null;
         if(w>.354&&w<11.794&&h<turn+flare*w+.021)top=apron;
         else if(u>48&&u<60.5&&abs(v)<40){
            for(let section of upperPassages){
              top=section(u,v,feet);if(top!==null)break
            }
         }
         return top!==null&&abs(top-feet)<.547?
            {room:deck,u,v,floor:base+top,id:null}:hit
      }
    }
    function level(u,v){
       const x=abs(u),z=abs(v),d=fieldRadius(u,v),w=(v-u-91.96)*diag,h=abs((v+u-23.8)*diag);
       if(u>=80.931&&u<86.584&&abs(v+1.234)<2.22){
          const step=eastSteps.find(([a,b])=>u>=a&&u<b);
          if(step)return step[2]
       }
       if(w>-.95&&w<20.341&&h<4.098)return w<15.89?.048:terrain(u,v)+.066;
       if(w>.035&&w<20.23&&h<4.841)return false;
       if(d<-.391){
          if(z>55.897&&z<57.425&&x<.516)return false;
          if(benchFootprints.some(([a,b,m,n])=>abs(u-a)<m&&abs(v-b)<n))return false;
          if(v>58.821&&abs(x-15.45)<2.188)return false;
          return turfY(u,v)
       }
       if(d<7.216)return lowerFloor(u,v,d);
       if(v>71.564&&v<92.179&&x<37.76){
          if(nearPortal(u,v))return 4.214;
          if(x<27.946||v>x+41.95&&hypot(x-27.744,max(v-82.187,0))<10.027)return false
       }
       if(u>-42.079&&u<-9.922&&v>-105.39&&v<-88.065)return false;
       if(hitPier(u,v))return false;
       for(let [x,z] of poles)if(hypot(u-x,v-z)<.78)return false;
       for(let [x,z] of plazaBins)if(hypot(u-x,v-z)<.566)return false;
       if(v>-75.194&&v<-74.182&&[-7.433,-3.605,0,3.605,7.433].some(i=>abs(u-i)<.51))return false;
       if(d<11.082)return apron;
       if(u>69.491&&u<72.71&&z<19.63)return 6.924;
       if(d<13.51||u>45.31&&u<64&&z<57)return terrain(u,v)+.052;
       return null
    }
    D.quadWalk=(x,z)=>{
       const p=segments.get(cell(bin(x),bin(z)));
       if(p)for(const [u,v,dx,dz,len2] of p){
          const t=clamp(((x-u)*dx+(z-v)*dz)/len2);
          if((x-u-t*dx)**2+(z-v-t*dz)**2<.0668)return false
       }
       if(!outside(x,z)){
          let hit=level(...local(x,z));
          if(hit!==null)return hit!==false
       }
       return existing?.(x,z)
    };
    D.quadY=(x,z)=>{
       if(!outside(x,z)){
          let hit=level(...local(x,z));
          if(typeof hit==='number')return hit+base
       }
       return oldFloor?.(x,z)
    }
  }
  bindAccess();
