// Keys run A0 to C8. Thin, overhanging keytops, a separate vertical facing,
// a dark keybed recess and a strip of red felt break up the specular across the row.
const ivory=material('porcelain keytop',{roughness:.272,metalness:0});
const sharps=material('satin ebony',{roughness:.308,metalness:.052});
const hide=material('quilted hide',{roughness:.523,metalness:0});
const key=1.233/52;
const sharp=i=>[0,2,3,5,6].includes(i%7)&&i>=0&&i<51;
B(piano,ebony,0,.665,.815,1.557,.109,.442,.016);
B(iron,0x090809,0,.723,.778,1.257,.012,.256,.002);
B(piano,ebony,0,.868,.605,1.536,.198,.11,.016);
B(piano,0x19161b,0,.871,.66,1.473,.184,.026,.0063);
B(brassPin,0xd2a65c,0,.967,.666,1.48,.0021,.0043,.0009);
B(felt,0x76111e,0,.7635,.681,1.238,.0187,.009,.002);
B(felt,0x401017,0,.7557,.688,1.238,.0094,.006,.0006);
B(piano,0x211e20,0,.709,.951,1.422,.016,.042,.0046);
B(brass,0xb6894a,0,.699,.96,1.413,.002,.023,.00066);
for(let j=-9;j<=9;j++){
  line(brassPin,j%2?0x956f38:0xd89e4d,j*.07-.0345,.962,.669,
      j*.07+.0345,.962,.669,.0041,.0041,12)
}
// A small decorative lyre inlay, with two rails continuing in the fallboard.
for(let sign of [-1,1]){
  const a=sign;
  for(let p of [[.004,.824,.014,.833],[.014,.833,.011,.848],[.011,.848,.016,.854],[.011,.848,.003,.848],[.004,.825,0,.825]])
     line(brassPin,0xf0c579,p[0]*a,p[1],.67335,p[2]*a,p[3],.67335,.00079,.00079,7);
  line(brassPin,0xd7a45d,a*.031,.836,.6733,a*.142,.836,.6733,.00045,.00045,6);
  B(brassPin,0xe5b967,a*.009,.8205,.6735,.016,.0021,.0012,.00045);
}
for(let j=-2;j<=2;j++)line(brassPin,0xf8c15c,j*.003,.829,.6732,j*.0039,.847,.6732,.00038,.0004,6);
/* @grand_score */
/* @grand_motion */
for(let f of [-1,1]){
  B(piano,ebony,.698*f,.774,.792,.151,.178,.379,.014);
  B(piano,0x17161b,.695*f,.859,.788,.153,.014,.369,.006);
  B(brassPin,0xb8945a,.696*f,.841,.981,.054,.011,.004,.0014);
  for(let x of [.679,.712])line(brassPin,0x6f5531,x*f,.841,.981,x*f,.841,.9836,.00198,.00198,8)
}
