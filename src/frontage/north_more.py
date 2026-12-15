from north_references import *
extra={
  "chem6": "https://patch.com/img/cdn/users/38189/2013/03/raw/3a1528612023c7f15652978c2e8c2748.jpg",
  "chem7": "https://www.stonybrook.edu/commcms/chemistry/images/faculty/chembio-training/Chemistry%20Blding%202.jpg",
  "chem8": "https://www.stonybrook.edu/commcms/facilities/_images/Future%20Projects%20-%20Chemistry%20Thumbnail.jpg",
  "frey4": "https://it.stonybrook.edu/sites/default/files/styles/scale_1280px/public/media-libraries/images/2024-03/frey-ext.jpg?itok=pTLO2VAi"
}
extra.update({
  "rc0": "https://www.stonybrook.edu/commcms/due/student_success/_images/campusrec.jpg",
  "rc3": "https://calendarmedia.blob.core.windows.net/assets/b3185402-e258-4405-bf94-df83fad94e45.jpg",
  "rc4": "https://www.stonybrook.edu/rec/_images/rec.png",
  "rc5": "https://www.stonybrook.edu/advancement/alumni/_images/campus-rec.jpg",
  "rc7": "https://img.athleticbusiness.com/files/base/abmedia/all/image/projects/2014/03/arch_FOM/2014/large/1038_2013AG16.417.jpg?auto=format%2Ccompress&fit=crop&h=586&q=70&w=879",
  "rc9": "https://architizer-prod.imgix.net/media/139326599246704.Stony_Brook.jpg?auto=format%2Ccompress&cs=strip&q=60&w=1680",
  "rc10": "https://patch.com/img/cdn/users/29647/2012/10/raw/4e5a53a60bbbb2369d4682e6a5d6f6d1.jpg"
})
if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:
        tasks=[pool.submit(ref.photo,k,v) for k,v in extra.items()]
        for task in tasks:task.result()
    board(extra,'more')
