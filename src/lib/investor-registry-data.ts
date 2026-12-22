// ============================================================================
// KGF FY 83/84 — investor registry, generated from the workbook's
// INVESTOR DATA sheet (85 investors, rows 3-87 — SN 56 was skipped in the
// source sheet, so serials run 1-86 with that historic gap preserved).
//
//   amount   = NAV-based investment amount G (cost basis: shares × entry NAV)
//   entryNav = entry NAV H (everyone joining on the same date pays that NAV)
//   wm       = WATERMARK — the actual money the investor put in (column J);
//              for legacy rows (highlighted yellow in the workbook) it differs
//              from the NAV-based amount because their share count was taken
//              from their cycle-2.1 portfolio value.
//   date     = entry date (historical record — never reset by a fee; rows
//              85-87 carry the workbook's 1-3 Jan 2026 legacy dates).
// ============================================================================

export interface RegistryRow {
  sn: number
  name: string
  phone?: string
  email?: string
  affiliation?: string
  entryDate: string
  /** NAV-based investment amount (Rs) — cost basis. */
  amount: number
  /** Entry NAV/share paid (Rs). */
  entryNav: number
  /** Watermark — the actual money raised from the investor (Rs). */
  wm: number
}

export const KGF_INVESTOR_REGISTRY: RegistryRow[] = [
  { sn: 1, name: 'AAGYA NEUPANE', phone: '9840033007', email: 'neupaneaagya02@gmail.com', affiliation: 'BBA', entryDate: '2026-07-17', amount: 14614.086813185068, entryNav: 9.98, wm: 15000 },
  { sn: 2, name: 'AASTHA GURAGAIN', phone: '9823300627', email: 'Asthaguragain0304@gmail.com', affiliation: 'FACULTY', entryDate: '2026-07-17', amount: 7987.716683802788, entryNav: 9.98, wm: 8000 },
  { sn: 3, name: 'ABHISHEK BISTA', phone: '9843419455', email: 'kgbista8@gmail.com', affiliation: 'FACULTY', entryDate: '2026-07-17', amount: 38970.9014967088, entryNav: 9.98, wm: 40000 },
  { sn: 4, name: 'ADARSH KHANAL', phone: '9841017319', email: 'adarsh.khanal@westcliff.edu', affiliation: 'BBA', entryDate: '2026-07-17', amount: 19969.29170950697, entryNav: 9.98, wm: 20000 },
  { sn: 5, name: 'AESANA SHRESTHA', phone: '9841259148', email: 'aesanashr@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 6, name: 'ALSON SHRESTHA', phone: '984-4076043', email: 'elsanshrestha1@gmail.com', affiliation: 'BSIT', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 7, name: 'ANIMESH KHAREL', phone: '9813784044', email: 'animeshkharel21@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 39389.54771275276, entryNav: 9.98, wm: 40000 },
  { sn: 8, name: 'ANKIT KUMAR SHAH', phone: '9819024361', email: 'a.shah.8561@westcliff.edu', affiliation: 'BBA', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 9, name: 'ANSU GROUP PVT. LTD.', affiliation: 'INSTITUTION', entryDate: '2026-09-06', amount: 99846.45854753486, entryNav: 9.98, wm: 100000 },
  { sn: 10, name: 'ANUP ACHARYA', phone: '9843651184', email: 'a.acharya.103@westcliff.edu', affiliation: 'MBA', entryDate: '2026-09-06', amount: 23933.196113844104, entryNav: 9.98, wm: 25000 },
  { sn: 11, name: 'ANUSKA PARAJULI', phone: '9708623910', email: 'a.parajuli.8836@westcliff.edu', affiliation: 'MBA', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 12, name: 'ARJUN THAPA', phone: '9840117064', email: 'arjun23thapa@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 9984.645854753486, entryNav: 9.98, wm: 10000 },
  { sn: 13, name: 'ASHIM ACHARYA', phone: '9840254735', email: 'acharyaashim13@gmail.com', affiliation: 'BSIT', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 14, name: 'AVAY RUMBA', phone: '9803593040', email: 'avayrumbakv@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 15, name: 'BISHAL RAJ SHRESTHA', phone: '9861158009', email: 'alevelbk@gmail.com', affiliation: 'MBA', entryDate: '2026-09-06', amount: 10161.374086382622, entryNav: 9.98, wm: 10000 },
  { sn: 16, name: 'BISHWA RAI', phone: '9818268655', email: 'bishwarae97@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 17, name: 'BISESH SHRESTHA', phone: '9813548430', email: 'sthabisesh@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 19485.455740677324, entryNav: 9.98, wm: 20000 },
  { sn: 18, name: 'BISHESHATA SHRESTHA', phone: '9843688741', email: 'shresthabisheshata@gmail.com', affiliation: 'ALUMNI', entryDate: '2026-09-06', amount: 9984.645854753486, entryNav: 9.98, wm: 10000 },
  { sn: 19, name: 'CHITTA RANJAN PANDEY', phone: '9841556178', email: 'chittaranjan@kingscollege.edu.np', affiliation: 'FACULTY', entryDate: '2026-09-06', amount: 4871.358942846405, entryNav: 9.98, wm: 5000 },
  { sn: 20, name: 'DRISTANT BHATTA', phone: '9863481866', email: '292dristantbhatta@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 9742.727870338662, entryNav: 9.98, wm: 10000 },
  { sn: 21, name: 'GARIMA SUBEDI', phone: '9843019476', email: 'garimasubedi831@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 5990.787512852091, entryNav: 9.98, wm: 6000 },
  { sn: 22, name: 'HARPREET KAUR', phone: '9863483233', email: 'harpreet.kaur@westcliff.edu', affiliation: 'BBA', entryDate: '2026-09-06', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 23, name: 'KABI RAJ AWASTHI', phone: '9811680177', email: 'kawasthi098@gmail.com', affiliation: 'BSIT', entryDate: '2026-09-06', amount: 4871.358942846405, entryNav: 9.98, wm: 5000 },
  { sn: 24, name: 'KING\'S COLLEGE PVT. LTD (Binod Ghwali)', affiliation: 'INSTITUTION', entryDate: '2026-09-06', amount: 97427.25873409492, entryNav: 9.98, wm: 100000 },
  { sn: 25, name: 'KUSHAL SHAKYA', phone: '9843164819', email: 'kushalshakya7@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 59535.567653888866, entryNav: 9.98, wm: 60000 },
  { sn: 26, name: 'MEDHA SHRESTHA', phone: '9849229527', email: 'medha@kingscollege.edu.np', affiliation: 'ALUMNI', entryDate: '2026-09-06', amount: 14614.086813185068, entryNav: 9.98, wm: 15000 },
  { sn: 27, name: 'MUSKAN SARDA', phone: '9840364768', email: 'muskansarda2119@gmail.com', affiliation: 'MBA', entryDate: '2026-09-06', amount: 19485.455740677324, entryNav: 9.98, wm: 20000 },
  { sn: 28, name: 'NAMAN MARWADI', phone: '9801044351', email: 'namanagr445@gmail.com', affiliation: 'BBA', entryDate: '2026-09-06', amount: 9742.727870338662, entryNav: 9.98, wm: 10000 },
  { sn: 29, name: 'NAMAN SAKHA', phone: '9817616012', email: 'namansakha@gmail.com', affiliation: 'MBA', entryDate: '2026-09-06', amount: 9984.645854753486, entryNav: 9.98, wm: 10000 },
  { sn: 30, name: 'NAROTTAM ARYAL', phone: '9851075631', email: 'narottam.aryal@gmail.com', affiliation: 'FACULTY', entryDate: '2026-09-06', amount: 24356.81468352373, entryNav: 9.98, wm: 25000 },
  { sn: 31, name: 'OSCAR MADHIKARMI', phone: '9851336755', email: 'madhikarmioscar@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 32, name: 'OJASHWI MAHARJAN', phone: '9851300006', email: 'ojashwi77@gmail.com', affiliation: 'ALUMNI', entryDate: '2026-08-16', amount: 10161.374086382622, entryNav: 9.98, wm: 10000 },
  { sn: 33, name: 'PRADEEP GHIMIRE', phone: '9851233939', email: 'pradeepghimire.np@gmail.com', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 9742.727870338662, entryNav: 9.98, wm: 10000 },
  { sn: 34, name: 'PRASAMSHA JAMKATEL', phone: '9761801900', email: 'prasamshajamkatel@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 9742.727870338662, entryNav: 9.98, wm: 10000 },
  { sn: 35, name: 'PRASHRIN SHRESTHA', phone: '9823006162', email: 'Prashrin1214@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 36, name: 'PRASIDDHA THAPA', phone: '9849169974', email: 'prasiddha.thapa1@gmail.com', affiliation: 'BSIT', entryDate: '2026-08-16', amount: 19969.29170950697, entryNav: 9.98, wm: 20000 },
  { sn: 37, name: 'PRATYUSH SHRESTHA', phone: '9842412010', email: 'shres.pratyush@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 14614.086813185068, entryNav: 9.98, wm: 15000 },
  { sn: 38, name: 'PRAYAS RAJOPADHYAYA', phone: '9851069496', email: 'rprayas@gmail.com', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 10161.374086382622, entryNav: 9.98, wm: 10000 },
  { sn: 39, name: 'RAJA RAM KADEL', phone: '9851036097', email: 'sandashpaudyal@kingscollege.edu.np', affiliation: 'ALUMNI', entryDate: '2026-08-16', amount: 99520.49979896056, entryNav: 9.98, wm: 100000 },
  { sn: 40, name: 'RAMILA TAMANG', phone: '9823567287', email: 'tamangramila2061@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 41, name: 'RIYA LAMICHHANE', phone: '9869330864', email: 'riyalamic2001@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 48713.62936704746, entryNav: 9.98, wm: 50000 },
  { sn: 42, name: 'SADIKSHYA HUMAGAIN', phone: '9845767811', email: 'sadikshyahumagain1@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 4999.99687025126, entryNav: 9.98, wm: 5272.48 },
  { sn: 43, name: 'SAGUN BABA SHRESTHA', phone: '9863333841', email: 'sashrestha2017@gmail.com', affiliation: 'ALUMNI', entryDate: '2026-08-16', amount: 9952.045986037716, entryNav: 9.98, wm: 10000 },
  { sn: 44, name: 'SAJESH KHADGI', phone: '9849276463', email: 'szskdgi@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 48713.62936704746, entryNav: 9.98, wm: 50000 },
  { sn: 45, name: 'SALIN AWALE', phone: '9840140309', email: 'salinawal01@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 19485.455740677324, entryNav: 9.98, wm: 20000 },
  { sn: 46, name: 'SANCHIT BHAKTA SHRESTHA', phone: '9840123243', email: 'sanchit.shrestha@westcliff.edu', affiliation: 'MBA', entryDate: '2026-08-16', amount: 20322.748172765245, entryNav: 9.98, wm: 20000 },
  { sn: 47, name: 'SANDESH POUDYAL', phone: '9851036097', email: 'sandashpaudyal@kingscollege.edu.np', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 29228.173626370135, entryNav: 9.98, wm: 30000 },
  { sn: 48, name: 'SANSKRITI PANDEY', phone: '9843922887', email: 'sanskritipandey0000@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 29953.937564260457, entryNav: 9.98, wm: 30000 },
  { sn: 49, name: 'SARTHAK THAPA', phone: '9863329860', email: 'sarthak@kingscollege.edu.np', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 49760.24989948028, entryNav: 9.98, wm: 50000 },
  { sn: 50, name: 'SARIKA BHAUKAJI', phone: '9863039816', email: 'sarikabhaukaji08@gmail.com', affiliation: 'STAFF', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 51, name: 'SAMEERA UPADHYAYA', phone: '9767833901', email: 's.upadhyaya.3348@westcliff.edu', affiliation: 'BSIT', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 52, name: 'SAUGAT KHADKA', phone: '9818057606', email: 'Saugatkhadka064@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 14976.968782130229, entryNav: 9.98, wm: 15000 },
  { sn: 53, name: 'SHIJA PATHAK', phone: '9849993327', email: 'shija2772@gmail.com', affiliation: 'BSIT', entryDate: '2026-08-16', amount: 4871.358942846405, entryNav: 9.98, wm: 5000 },
  { sn: 54, name: 'SHREEKA BHATTA', phone: '9840892678', email: 'Shreekabhatta004@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 10161.374086382622, entryNav: 9.98, wm: 10000 },
  { sn: 55, name: 'SHREESH PRASAD SHRESTHA', phone: '9841162178', email: 'soulslayer899@gmail.com', affiliation: 'ALUMNI', entryDate: '2026-08-16', amount: 14976.968782130229, entryNav: 9.98, wm: 15000 },
  { sn: 57, name: 'SIJAN SHRESTHA', phone: '9808100067', email: 'Sijankop23@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 58, name: 'SIMONE SHREE PATHAK BAIJU', phone: '9808578897', email: 'shreesimone@gmail.com', affiliation: 'BSCS', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 59, name: 'SUBIGYA MAN TULADHAR', phone: '9808958580', email: 'Subigyamt@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 10161.374086382622, entryNav: 9.98, wm: 10000 },
  { sn: 60, name: 'SUMIRA SHRESTHA', phone: '9843205965', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 4871.358942846405, entryNav: 9.98, wm: 5000 },
  { sn: 61, name: 'SUNISCHIT AGRAWAL', phone: '9813202571', email: 's.agrawal.106@westcliff.edu', affiliation: 'BBA', entryDate: '2026-08-16', amount: 4871.358942846405, entryNav: 9.98, wm: 5000 },
  { sn: 62, name: 'SUSHAM RAJBHANDARI', phone: '9840060717', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 4871.358942846405, entryNav: 9.98, wm: 5000 },
  { sn: 63, name: 'SUSHANT RIJAL', phone: '9843694308', email: 'Sushant@kingscollege.edu.np', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 49923.22927376743, entryNav: 9.98, wm: 50000 },
  { sn: 64, name: 'SWASTI SHAKYA', phone: '9803044719', email: 'swasti.shakya5@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 6819.91250463082, entryNav: 9.98, wm: 7000 },
  { sn: 65, name: 'SWEEKRITI PARAJULI', phone: '9763485427', email: 'sweekritiparajuli5@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 66, name: 'SWOJAN KARKI', phone: '9869033793', entryDate: '2026-08-16', amount: 9952.045986037716, entryNav: 9.98, wm: 10000 },
  { sn: 67, name: 'SWORUP DAHAL', phone: '9818105158', email: 'sworupdahal3@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 68, name: 'UMES SHRESTHA', phone: '9841239657', email: 'umes.shrestha@gmail.com', affiliation: 'FACULTY', entryDate: '2026-08-16', amount: 19485.455740677324, entryNav: 9.98, wm: 20000 },
  { sn: 69, name: 'YUBIK NAKARMI', phone: '9813913837', email: 'yubikprakash@gmail.com', affiliation: 'BSCS', entryDate: '2026-08-16', amount: 4992.322927376743, entryNav: 9.98, wm: 5000 },
  { sn: 70, name: 'YUJIN ADHIKARI', phone: '9847800000', email: 'yujinadhikari321@gmail.com', affiliation: 'BSCS', entryDate: '2026-08-16', amount: 10161.374086382622, entryNav: 9.98, wm: 10000 },
  { sn: 71, name: 'Ashra Shrestha', phone: '9700534189', email: 'Ashra6tha@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 100000, entryNav: 9.98, wm: 100000 },
  { sn: 72, name: 'Ashish Thagunna', phone: '9843392299', email: 'a.thagunna.3352@westcliff.edu', affiliation: 'BBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 73, name: 'Sitashma Mainali', phone: '9861524980', email: 'mainalisitashma@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 74, name: 'Samyam Pokharel', phone: '9810403272', email: 'samyampokharel132@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 10000, entryNav: 9.98, wm: 10000 },
  { sn: 75, name: 'Shreeya Rawal', phone: '9849942707', email: 'shreeyar34@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 76, name: 'Mukesh Sah', phone: '9810000883', email: 'm.sah.5123@westcliff.edu', affiliation: 'BBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 77, name: 'Niraj Kumar Yadhav', phone: '9844241127', email: 'mailnirajyadav91@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 78, name: 'Bishal Shrestha', phone: '9841970832', email: 'gamerbishal332@gmail.com', affiliation: 'BSCS', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 79, name: 'Swaraj Karna', phone: '9813502487', email: 'swarajkarna8@gmail.com', affiliation: 'BBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 80, name: 'Milan Rai', phone: '9851210014', email: 'milanrai.np@gmail.com', affiliation: 'MBA', entryDate: '2026-08-16', amount: 5000, entryNav: 9.98, wm: 5000 },
  { sn: 81, name: 'Kabish Pokhrel', phone: '9866189724', email: 'kabishpok@gmail.com', affiliation: 'BSCS', entryDate: '2026-08-16', amount: 20000, entryNav: 9.98, wm: 20000 },
  { sn: 82, name: 'KING\'S COLLEGE PVT. LTD (2)', affiliation: 'INSTITUTION', entryDate: '2026-08-16', amount: 100000, entryNav: 9.71, wm: 100000 },
  { sn: 83, name: 'Bikram Timalsina', phone: '9745932282', email: 'timalsinab495@gmail.com', affiliation: 'BSCS', entryDate: '2026-08-16', amount: 80000, entryNav: 9.71, wm: 80000 },
  { sn: 84, name: 'Shashwat Manandhar', phone: '9860982898', email: 's.manandhar.6731@westcliff.edu', affiliation: 'BBA', entryDate: '2026-01-01', amount: 5000, entryNav: 9.731148590538387, wm: 5000 },
  { sn: 85, name: 'Bikram Timalsina (2)', phone: '9745932282', email: 'timalsinab495@gmail.com', affiliation: 'BSCS', entryDate: '2026-01-02', amount: 125000, entryNav: 9.035211786158229, wm: 125000 },
  { sn: 86, name: 'Chirag GC', phone: '9851107204', email: 'gcchirag727@gmail.com', affiliation: 'ALUMNI', entryDate: '2026-01-03', amount: 3987.17, entryNav: 8.865, wm: 3987.17 },
]
