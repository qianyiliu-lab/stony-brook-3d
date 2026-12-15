"""Diagnostics for seating heights and threshold registration."""
from survey import *
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
x,y,z,amp,c,n,r=points()
u,v=rect(x,z)
p=(u>-25)&(u<52)&(v>-56)&(v<42)&(y>-5.5)&(y<.95)
fig,axs=plt.subplots(1,2,figsize=(15,9),sharex=True,sharey=True)
for j,ax in enumerate(axs):
   ax.scatter(u[p],v[p],c=[y,amp][j][p],cmap=['turbo','inferno'][j],s=2,vmin=[-4.25,0][j],vmax=[.55,np.percentile(amp[p],98)][j])
   ax.set_aspect(1);ax.set_xticks(np.arange(-24,52,4));ax.set_yticks(np.arange(-56,42,4));ax.tick_params(labelsize=8)
   ax.set_xlim(-25,51);ax.set_ylim(42,-56);ax.grid(alpha=.20)
fig.tight_layout();fig.savefig(root/'relief/steps.png',dpi=85)
fig,axs=plt.subplots(5,1,figsize=(13,8),sharex=True,sharey=True)
for j,ax in enumerate(axs):
   G=[[-18,-14],[-3,1],[5,10],[14,32],[39,43]][j]
   p=(u>G[0])&(u<G[1])&(v>-56)&(v<38)&(y>-5.3)&(y<1.8)
   ax.scatter(v[p],y[p],c=u[p],cmap='turbo',s=2)
   ax.set_xticks(np.arange(-54,39,2));ax.set_yticks(np.arange(-4.5,1,.5));ax.tick_params(labelsize=7)
   ax.set_xlim(-54,36);ax.set_ylim(-4.6,.99);ax.grid(alpha=.30);ax.set_ylabel(str(G))
fig.tight_layout();fig.savefig(root/'relief/transects.png',dpi=95)
