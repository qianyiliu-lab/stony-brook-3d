let update;
if(native)installModel();else update=installRealtime();
D.traffic={stats,blocked,update,root};
return D.traffic
