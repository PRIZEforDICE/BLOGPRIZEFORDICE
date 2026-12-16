export interface EditorialEntry {
  id: string;
  title: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  image?: string;
  artworkVariant?: 'vinyl' | 'waves' | 'prism' | 'monolith' | 'grid' | 'book';
  accentTone?: string;
  heroBgText?: string;
  leadHeading?: string;
  inlineImage?: string;
  inlineCaption?: string;
  callouts?: { title: string; body: string }[];
  bulletHighlights?: { bold: string; text: string }[];
  excerpt: string;
  body: string[];
  originalLyrics?: { label: string; lines: string[] }[];
  thaiLyrics?: { label: string; lines: string[] }[];
  tags?: string[];
}

export const LATEST_POSTS: EditorialEntry[] = [
  {
    id: 'latest-world-tour-2026',
    title: 'เริ่มแล้ว! BTS เปิดฉากเวิลด์ทัวร์ที่เกาหลีเมษานี้ พบกันที่ไทยสิ้นปี 3, 5-6 ธ.ค.',
    category: 'THE LATEST',
    author: 'CANDY',
    date: 'January 4, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'การกลับมารวมตัวครบ 7 คนบนเวทีสเตเดียมอีกครั้ง พร้อมตารางเวิลด์ทัวร์ครั้งประวัติศาสตร์ที่เริ่มต้น ณ กรุงโซลและปักหมุดกรุงเทพฯ ช่วงปลายปี',
    body: [
      'หลังจากการรอคอยอันยาวนาน ในที่สุด BTS ก็ประกาศเปิดฉากเวิลด์ทัวร์เต็มรูปแบบอย่างเป็นทางการ โดยประเดิมคอนเสิร์ตแรกที่กรุงโซล ประเทศเกาหลีใต้ ในเดือนเมษายน ก่อนเดินทางพบปะ ARMY ทั่วทุกภูมิภาค',
      'สำหรับประเทศไทย มีกำหนดจัดแสดงทั้งหมด 3 รอบในวันที่ 3, 5 และ 6 ธันวาคม ณ ราชมังคลากีฬาสถาน ซึ่งถือเป็นการกลับมาเยือนกรุงเทพฯ ในรอบหลายปีพร้อมโปรดักชันแสงสีเสียงชุดใหม่ทั้งหมด',
      'บทความนี้รวบรวมไทม์ไลน์การเปิดจำหน่ายบัตร สิทธิประโยชน์ของสมาชิก ARMY Membership และข้อควรรู้ในการเตรียมตัวก่อนเข้าชมคอนเสิร์ตเพื่อให้ทุกคนไม่พลาดทุกช่วงเวลาสำคัญ'
    ]
  },
  {
    id: 'latest-presidential-award',
    title: 'BTS คว้ารางวัลประกาศเกียรติคุณจากประธานาธิบดี',
    category: 'THE LATEST',
    author: 'CANDY',
    date: 'January 4, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineImage: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    excerpt:
      'เกียรติยศระดับชาติที่มอบให้แก่ผลงานด้านวัฒนธรรมและการเผยแพร่ภาษาเกาหลีผ่านบทเพลงสู่ผู้ฟังทั่วโลกอย่างต่อเนื่อง',
    body: [
      'BTS ได้รับการเชิดชูเกียรติด้วยรางวัลประกาศเกียรติคุณจากประธานาธิบดีแห่งสาธารณรัฐเกาหลี จากบทบาทในการยกระดับภาพลักษณ์ทางวัฒนธรรมร่วมสมัยและสร้างแรงบันดาลใจเชิงบวกแก่เยาวชนทั่วโลก',
      'คณะกรรมการคัดเลือกได้กล่าวถึงความสม่ำเสมอของศิลปินทั้ง 7 คน ที่ยังคงยืนหยัดถ่ายทอดเรื่องราวชีวิต ความหวัง และความจริงใจผ่านผลงานภาษาเกาหลีอย่างไม่ลดละ'
    ]
  },
  {
    id: 'latest-donations-archive',
    title: 'รายการบริจาคทั้งหมดของ BTS ตั้งแต่ปี 2017 จนถึงปัจจุบัน',
    category: 'THE LATEST',
    author: 'CANDY',
    date: 'December 15, 2024',
    readTime: '7 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'grid',
    accentTone: '#A78BFA',
    excerpt:
      'บันทึกการส่งต่อพลังใจสู่สังคมอย่างเป็นรูปธรรม ทั้งในนามวงและสมาชิกแต่ละคน ตั้งแต่แคมเปญ Love Myself จนถึงโครงการเพื่อการศึกษาและสิ่งแวดล้อม',
    body: [
      'นับตั้งแต่ปี 2017 BTS และแฟนคลับได้ร่วมกันสร้างวัฒนธรรมแห่งการแบ่งปันอย่างต่อเนื่อง ผ่านแคมเปญ Love Myself ร่วมกับ UNICEF รวมถึงการบริจาคเพื่อสนับสนุนทุนการศึกษา เด็กผู้ด้อยโอกาส บุคลากรทางการแพทย์ และการฟื้นฟูผู้ประสบภัย',
      'คลังข้อมูลฉบับนี้จัดเรียงรายการบริจาคที่ได้รับการยืนยันอย่างเป็นทางการตามลำดับปี พร้อมรายละเอียดองค์กรผู้รับมอบเพื่อให้เห็นภาพการเดินทางด้านสังคมของทั้ง 7 คนอย่างครบถ้วน'
    ]
  },
  {
    id: 'latest-golden-jungkook',
    title: '‘GOLDEN’ อัลบั้มเดี่ยวชุดแรกของ Jung Kook มังเน่ทองคำแห่งวง BTS',
    category: 'THE LATEST',
    author: 'CANDY',
    date: 'November 2, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineImage: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'prism',
    accentTone: '#C084FC',
    excerpt:
      'เจาะลึกช่วงเวลาทองคำของจองกุกผ่าน 11 บทเพลงที่สะท้อนพัฒนาการทางเสียงร้องและเสน่ห์บนเวทีป็อประดับสากล',
    body: [
      '‘GOLDEN’ รวบรวมช่วงเวลาอันเปล่งประกายของจองกุกในฐานะศิลปินเดี่ยว ถ่ายทอดอารมณ์ที่หลากหลายตั้งแต่เพลงป็อปจังหวะสนุกอย่าง Standing Next to You ไปจนถึงบัลลาดแสนละเมียดละไมอย่าง Hate You',
      'ทุกแทร็กในอัลบั้มแสดงให้เห็นถึงความยืดหยุ่นของโทนเสียงและการสื่อสารอารมณ์ที่เติบโตขึ้นอย่างชัดเจน ตอกย้ำฉายามังเน่ทองคำที่ไม่ได้มาเพราะโชคช่วย'
    ]
  },
  {
    id: 'latest-contract-renewal',
    title: 'สาเหตุที่ BTS ต่อสัญญา: ความรักต่อการเป็นวงเดียวกันของ BTS ทั้ง 7 คน',
    category: 'THE LATEST',
    author: 'CANDY',
    date: 'September 21, 2023',
    readTime: '4 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineImage: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    excerpt:
      'เบื้องหลังการตัดสินใจต่อสัญญาฉบับใหม่ที่ยืนยันคำมั่นสัญญาว่า "การเดินทางของเรายังไม่จบลงที่นี่"',
    body: [
      'ข่าวการต่อสัญญาของสมาชิก BTS ทั้ง 7 คนกลายเป็นข้อความแห่งความมั่นใจที่ส่งตรงถึง ARMY ทั่วโลก ท่ามกลางช่วงเวลาที่แต่ละคนกำลังปฏิบัติหน้าที่และเติบโตในเส้นทางเดี่ยวของตนเอง',
      'สิ่งสำคัญที่สุดที่อยู่เบื้องหลังการตัดสินใจครั้งนี้ไม่ใช่เพียงเรื่องธุรกิจ หากแต่เป็นความผูกพันและความเคารพในดนตรีที่พวกเขามีต่อกันและต่อเวทีที่สร้างขึ้นร่วมกันมาตลอดทศวรรษ'
    ]
  }
];

export const ARIRANG_LYRICS: EditorialEntry[] = [
  {
    id: 'lyric-come-over',
    title: 'BTS – Come Over (Prod. SUGA) [ARIRANG Deluxe Vinyl]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'April 3, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'คำแปลเนื้อเพลงภาษาไทยและหมายเหตุการตีความจากฉบับ Deluxe Vinyl โปรดิวซ์โดย SUGA',
    body: [
      'บทเพลงโบนัสแทร็กจากฉบับแผ่นเสียง ARIRANG Deluxe Vinyl ที่ผสมผสานจังหวะอะคูสติกอันอบอุ่นเข้ากับเสียงซินธ์ละมุนละไม ถ่ายทอดคำเชิญชวนให้ก้าวข้ามความลังเลในคืนที่เงียบสงบ'
    ],
    originalLyrics: [
      {
        label: 'Verse 1',
        lines: [
          '늦은 밤 창밖엔 작은 불빛만 남아',
          '망설이던 발걸음 이제는 멈춰 서서',
          '이리로 와, 우리가 쉬어갈 자리로'
        ]
      }
    ],
    thaiLyrics: [
      {
        label: 'ท่อนที่ 1',
        lines: [
          'ยามดึกสงัด นอกหน้าต่างเหลือเพียงแสงไฟดวงน้อย',
          'ก้าวเท้าที่เคยลังเล บัดนี้ขอจงหยุดพักลงตรงนี้',
          'เดินเข้ามาสิ มายังพื้นที่ที่เราจะได้พักหายใจด้วยกัน'
        ]
      }
    ]
  },
  {
    id: 'lyric-hooligan',
    title: 'BTS – Hooligan [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 25, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'พลังฮิปฮอปดุดันที่ตั้งคำถามต่อกรอบเกณฑ์ของสังคมและการยืนหยัดในตัวตน',
    body: ['การกลับมาของไลน์แร็ปอันจัดจ้านผสานท่อนฮุกที่ชวนปลุกพลัง พร้อมจังหวะกลองหนักแน่นอันเป็นเอกลักษณ์ของ BTS'],
    thaiLyrics: [
      {
        label: 'Chorus (แปลไทย)',
        lines: [
          'ใครจะเรียกเราว่าคนนอกคอกก็ช่างปะไร',
          'เส้นทางที่เราเหยียบย่ำไม่เคยขออนุญาตจากใคร',
          'เสียงหัวเราะในค่ำคืนนี้จะเป็นคำตอบทั้งหมดเอง'
        ]
      }
    ]
  },
  {
    id: 'lyric-fya',
    title: 'BTS – FYA [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 25, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'prism',
    accentTone: '#A855F7',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'เปลวไฟที่จุดติดขึ้นใหม่เมื่อความฝันและเสียงดนตรีกลับมาบรรจบกันอีกครั้ง',
    body: ['คำแปลภาษาไทยพร้อมคำอธิบายเชิงสัญลักษณ์ของการจุดไฟในใจที่ไม่เคยมอดดับ'],
    thaiLyrics: [
      {
        label: 'Chorus (แปลไทย)',
        lines: [
          'เปลวไฟดวงเดิมยังคงเต้นระริกอยู่กลางอก',
          'แม้ลมหนาวจะพัดผ่านกี่ฤดูกาลก็ไม่เคยจางหาย'
        ]
      }
    ]
  },
  {
    id: 'lyric-swim',
    title: 'BTS – SWIM [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'waves',
    accentTone: '#8B5CF6',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'แหวกว่ายผ่านกระแสคลื่นแห่งกาลเวลาด้วยหัวใจที่นิ่งสงบและมั่นคง',
    body: ['บทเพลงจังหวะล่องลอยที่เปรียบชีวิตเหมือนท้องทะเลกว้างใหญ่ ไม่ว่าคลื่นจะสูงเพียงใด เรายังคงประคองตัวและว่ายเคียงข้างกันไปได้เสมอ'],
    thaiLyrics: [
      {
        label: 'Pre-Chorus (แปลไทย)',
        lines: [
          'ปล่อยให้กระแสน้ำโอบอุ้มความเหนื่อยล้าเอาไว้',
          'แค่หายใจเข้าลึก ๆ แล้วปล่อยตัวเองลอยไปกับทำนองนี้'
        ]
      }
    ]
  },
  {
    id: 'lyric-into-the-sun',
    title: 'BTS – Into the Sun [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'vinyl',
    accentTone: '#BA86FB',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'บทเพลงแห่งรุ่งอรุณที่บอกเล่าการก้าวออกจากเงามืดสู่แสงสว่างบทใหม่',
    body: ['ซาวด์อินดี้ร็อกผสมป็อปที่ค่อยๆ ไต่ระดับความสว่างไสว สื่อถึงวันพรุ่งนี้ที่รออยู่ปลายขอบฟ้า'],
    thaiLyrics: [
      {
        label: 'Verse (แปลไทย)',
        lines: [
          'เราวิ่งฝ่าความมืดมิดมามากพอแล้ว',
          'ถึงเวลาหันหน้าเข้าหาดวงตะวันและเริ่มต้นใหม่อีกครั้ง'
        ]
      }
    ]
  },
  {
    id: 'lyric-please',
    title: 'BTS – Please [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'grid',
    accentTone: '#C084FC',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'คำภาวนาอันเรียบง่ายและจริงใจที่สุดผ่านไลน์ประสานเสียงร้องทั้งสี่คน',
    body: ['บทเพลงบัลลาดอาร์แอนด์บีที่เน้นอารมณ์เสียงร้องอันเปลือยเปล่าและซื่อตรง'],
    thaiLyrics: [
      {
        label: 'Bridge (แปลไทย)',
        lines: [
          'ได้โปรดอย่าปล่อยมือในวันที่โลกหมุนเร็วเกินไป',
          'ขอเพียงเธออยู่ตรงนี้ เสียงเพลงของฉันก็มีความหมายแล้ว'
        ]
      }
    ]
  },
  {
    id: 'lyric-one-more-night',
    title: 'BTS – One More Night [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#9333EA',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'อีกเพียงหนึ่งค่ำคืนที่ขอเก็บความทรงจำไว้ให้นานที่สุดก่อนรุ่งสางมาถึง',
    body: ['เพลงซินธ์ป็อปจังหวะนุ่มนวลที่ชวนให้นึกถึงบรรยากาศท้ายคอนเสิร์ตเมื่อแสงไฟค่อยๆ หรี่ลง'],
    thaiLyrics: [
      {
        label: 'Chorus (แปลไทย)',
        lines: [
          'ขออีกเพียงหนึ่งค่ำคืนที่เราจะไม่ต้องรีบร้อนจากลา',
          'เก็บเสียงปรบมือและรอยยิ้มนี้ไว้ในห้วงเวลาของเรา'
        ]
      }
    ]
  },
  {
    id: 'lyric-merry-go-round',
    title: 'BTS – Merry Go Round [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'วงเวียนของชีวิตและการกลับมาพบกันอีกครั้งในจุดเดิมด้วยหัวใจที่เติบโตกว่าเก่า',
    body: ['เปรียบเปรยการหมุนวนของม้าหมุนกับวัฏจักรของการพบเจอ การแยกย้าย และการหวนคืน'],
    thaiLyrics: [
      {
        label: 'Outro (แปลไทย)',
        lines: [
          'โลกหมุนวนเป็นวงกลมพาเรากลับมาเจอกันเสมอ',
          'แม้เวลาจะเปลี่ยนไป แต่สายตาคู่นั้นยังคงเดิม'
        ]
      }
    ]
  },
  {
    id: 'lyric-like-animals',
    title: 'BTS – Like Animals [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'prism',
    accentTone: '#A78BFA',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'สัญชาตญาณดิบแห่งการมีชีวิตและการปลดปล่อยความรู้สึกอย่างซื่อตรง',
    body: ['ซาวด์เบสเข้มข้นที่สะท้อนความกระหายในการสร้างสรรค์และอิสรภาพทางดนตรี'],
    thaiLyrics: [
      {
        label: 'Verse (แปลไทย)',
        lines: [
          'ปลดเปลื้องทุกหน้ากากแล้วฟังเสียงหัวใจที่เต้นแรง',
          'มีชีวิตอยู่ตามสัญชาตญาณที่ซื่อสัตย์ต่อตัวเอง'
        ]
      }
    ]
  },
  {
    id: 'lyric-2-0',
    title: 'BTS – 2.0 [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'grid',
    accentTone: '#BA86FB',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'บทที่สองของ BTS ที่ไม่ได้ลบอดีตทิ้ง แต่ต่อยอดจากทุกบาดแผลและความงดงามที่ผ่านมา',
    body: ['แทร็กเชิงประกาศศักดาของการก้าวเข้าสู่ทศวรรษใหม่ในฐานะศิลปินที่สมบูรณ์แบบยิ่งขึ้น'],
    thaiLyrics: [
      {
        label: 'Chorus (แปลไทย)',
        lines: [
          'นี่ไม่ใช่จุดจบ แต่คือฉบับที่สองที่กล้าหาญกว่าเดิม',
          'ทุกก้าวที่เคยล้มกลายมาเป็นฐานที่มั่นให้เราในวันนี้'
        ]
      }
    ]
  },
  {
    id: 'lyric-aliens',
    title: 'BTS – Aliens [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'vinyl',
    accentTone: '#C084FC',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'ถึงผู้ที่รู้สึกว่าตนเองแตกต่างจากโลกใบนี้ จงรู้ไว้ว่าคุณไม่ได้อยู่เพียงลำพังในจักรวาล',
    body: ['บทเพลงแนวอัลเทอร์เนทีฟป็อปที่โอบกอดคนแปลกแยกและความแตกต่างอันงดงามของมนุษย์'],
    thaiLyrics: [
      {
        label: 'Verse (แปลไทย)',
        lines: [
          'หากโลกนี้ดูแปลกแยกเกินไปสำหรับเธอ',
          'มาสร้างดาวเคราะห์ดวงเล็กๆ ของเราเองตรงนี้กันเถอะ'
        ]
      }
    ]
  },
  {
    id: 'lyric-they-dont-know',
    title: 'BTS – they don’t know ’bout us [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#8B5CF6',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'เรื่องราวระหว่างศิลปินกับแฟนคลับที่มีเพียงเราเท่านั้นที่เข้าใจความหมายลึกซึ้งของมัน',
    body: ['บทเพลงที่เขียนถึงสายสัมพันธ์อันแน่นแฟ้นระหว่าง BTS และ ARMY ตลอดสิบกว่าปีที่ผ่านมา'],
    thaiLyrics: [
      {
        label: 'Chorus (แปลไทย)',
        lines: [
          'คนภายนอกอาจไม่เคยเข้าใจเรื่องราวระหว่างเรา',
          'แต่เพียงแค่มองตากัน เราก็รู้ว่าผ่านอะไรมาด้วยกันบ้าง'
        ]
      }
    ]
  },
  {
    id: 'lyric-normal',
    title: 'BTS – NORMAL (Explicit Ver.) [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '4 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'waves',
    accentTone: '#A855F7',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'คำสารภาพอย่างตรงไปตรงมาถึงความปรารถนาในชีวิตธรรมดาภายใต้แสงสปอตไลต์',
    body: ['แทร็กที่สำรวจความย้อนแย้งระหว่างชื่อเสียงระดับโลกกับความต้องการความสงบเรียบง่ายในฐานะมนุษย์คนหนึ่ง'],
    thaiLyrics: [
      {
        label: 'Verse (แปลไทย)',
        lines: [
          'บางครั้งฉันก็แค่อยากเดินออกไปซื้อกาแฟเงียบๆ',
          'อยากลองสัมผัสคำว่าธรรมดาดูสักวันโดยไม่ต้องกังวลสายตาใคร'
        ]
      }
    ]
  },
  {
    id: 'lyric-body-to-body',
    title: 'BTS – Body to Body [ARIRANG]',
    category: 'LYRICS',
    author: 'CANDY',
    date: 'March 21, 2026',
    readTime: '3 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'prism',
    accentTone: '#BA86FB',
    tags: ['#อัลบั้ม ARIRANG'],
    excerpt: 'จังหวะฟังก์และอิเล็กทรอนิกส์ที่ปลุกพลังงานการเต้นบนเวทีให้กลับมาลุกโชน',
    body: ['แทร็กเปิดม่านความสนุกของอัลบั้มที่ออกแบบมาเพื่อการแสดงสดในสเตเดียมโดยเฉพาะ'],
    thaiLyrics: [
      {
        label: 'Chorus (แปลไทย)',
        lines: [
          'ขยับเข้ามาให้เสียงเบสเชื่อมจังหวะหัวใจเข้าด้วยกัน',
          'ค่ำคืนนี้มีเพียงดนตรีที่พาเราเคลื่อนไหวเป็นหนึ่งเดียว'
        ]
      }
    ]
  }
];

export const STORY_CARDS: EditorialEntry[] = [
  {
    id: 'story-2025',
    title: 'BTS กำลังมุ่งหน้าสู่ปี 2025 อย่างไร',
    category: 'THE STORY',
    author: 'toei',
    date: 'November 23, 2023',
    readTime: '6 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    heroBgText: 'BTS 2025',
    leadHeading: 'บทที่สองของวงดนตรีที่ไม่เคยหยุดตั้งคำถามต่อศิลปะ ตัวตน และคำสัญญาที่มีต่อผู้ฟังทั่วโลก',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'มุมมองการเติบโตของบทเพลงและตัวตนในช่วงเปลี่ยนผ่าน ก่อนการหวนคืนสู่เวทีร่วมกันอีกครั้ง',
    body: [
      'ตลอดระยะเวลาของการทำงานเดี่ยว สมาชิกแต่ละคนได้ทดลองแนวดนตรีและภาษาการเล่าเรื่องที่แตกต่างกันออกไป ตั้งแต่ร็อก อาร์แอนด์บี แจ๊ส ฮิปฮอป ไปจนถึงป็อปและอัลเทอร์เนทีฟ การได้ยืนอยู่ตรงกลางเวทีด้วยชื่อของตัวเองเพียงลำพังทำให้ทั้ง 7 คนได้ค้นพบเสียงภายในที่ไม่เคยมีโอกาสหยิบมาเล่ามาก่อน',
      'กว่าทศวรรษที่ผ่านมา หนึ่งในเหตุผลที่สายสัมพันธ์ระหว่าง BTS และ ARMY ไม่เคยคลอนแคลนแม้ในวันที่ไม่ได้ยืนเรียงแถวบนเวทีเดียวกัน คือความซื่อสัตย์ต่อช่วงเวลาปัจจุบัน พวกเขาไม่ได้เร่งรีบเติมเต็มช่องว่างด้วยผลงานฉาบฉวย หากแต่ใช้เวลาบ่มเพาะประสบการณ์ชีวิตจริงเพื่อให้การกลับมาพบกันอีกครั้งมีความหมายลึกซึ้งกว่าเดิม',
      'ย้อนกลับไปในช่วงพักบทแรกของวง สมาชิกทุกคนต่างพูดเป็นเสียงเดียวกันว่า การแยกย้ายออกไปเติบโตไม่ได้ทำให้ความเป็น BTS เลือนหายไป ตรงกันข้าม มันคือการนำเฉดสีใหม่ๆ กลับมาเติมลงในผืนผ้าใบเดียวกันเมื่อฤดูกาลแห่งการรวมตัวมาถึง',
      'เมื่อสมาชิกแต่ละคนทยอยปลดปล่อยผลงานที่กลั่นจากความทรงจำส่วนตัว ไม่ว่าจะเป็น Indigo, FACE, D-DAY, Jack In The Box, Layover, GOLDEN หรือ The Astronaut ภาพรวมทางศิลปะของ BTS จึงขยายกว้างขึ้นอย่างที่ไม่เคยปรากฏมาก่อนในประวัติศาสตร์วงการดนตรีร่วมสมัย'
    ],
    callouts: [
      {
        title: 'ICYMI: คำมั่นสัญญาเรื่องการรวมตัวในบทถัดไปของ BTS ทั้ง 7 คน',
        body: '“ในวันที่เราทุกคนกลับมาอยู่พร้อมหน้าพร้อมตากันอีกครั้ง พลังงานและเรื่องราวที่เราสะสมมาจากเส้นทางของแต่ละคนจะหลอมรวมกันกลายเป็นบทเพลงที่แข็งแกร่งและจริงใจยิ่งกว่าที่เคยเป็นมาแน่นอนครับ”'
      }
    ],
    bulletHighlights: [
      {
        bold: 'การขยายพรมแดนทางดนตรี:',
        text: 'สมาชิกทั้ง 7 คนได้ร่วมงานกับโปรดิวเซอร์ ศิลปิน และนักดนตรีหลากหลายวัฒนธรรม ตั้งแต่ตำนานฮิปฮอปจนถึงอินดี้ป็อปฝั่งตะวันตก'
      },
      {
        bold: 'ความแข็งแรงของคอมมูนิตี้:',
        text: 'ARMY ทั่วโลกยังคงส่งต่อแรงสนับสนุนผ่านโปรเจกต์เพื่อสังคม การแปลบทความ และพื้นที่แลกเปลี่ยนความคิดเห็นอย่างต่อเนื่อง'
      },
      {
        bold: 'ก้าวต่อไปบนเวทีสเตเดียม:',
        text: 'การต่อสัญญารอบใหม่ยืนยันความตั้งใจร่วมกันในการเดินหน้าสร้างสรรค์บทเพลงและคอนเสิร์ตระดับโลกต่อไปในระยะยาว'
      }
    ]
  },
  {
    id: 'story-promise',
    title: 'Promise — เราสัญญานะว่าจะเป็น แสงสว่างที่สวยงามให้กับตัวเอง',
    category: 'THE STORY',
    author: 'iamlucky23',
    date: 'December 12, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    heroBgText: 'PROMISE',
    leadHeading: 'เมื่อความอ่อนโยนต่อตัวเองกลายเป็นบทเพลงที่โอบกอดหัวใจของผู้คนนับล้านในคืนที่มืดมนที่สุด',
    inlineImage: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'บันทึกความรู้สึกต่อบทเพลง Promise ของจีมิน คำปลอบโยนในวันที่ใจตัวเองอ่อนล้าที่สุด',
    body: [
      'ในค่ำคืนที่เสียงวิจารณ์ภายในใจดังกว่าเสียงรอบข้าง เพลง Promise เตือนให้เรารู้ว่าคนแรกที่เราควรให้คำสัญญาและโอบกอดอย่างอ่อนโยนที่สุด คือตัวเราเอง',
      'ท่วงทำนองกีตาร์โปร่งที่เรียบง่ายและเสียงร้องอันสั่นเครือแต่จริงใจของจีมิน กลายเป็นพื้นที่ปลอดภัยให้ใครหลายคนได้อนุญาตให้ตัวเองร้องไห้ โดยไม่ต้องรู้สึกผิดที่กำลังอ่อนแอ',
      'ตลอดหลายปีหลังการเผยแพร่ เพลงนี้ไม่ได้หยุดอยู่แค่ในซาวด์คลาวด์ หากยังถูกนำมาเปิดฟังซ้ำในคืนก่อนสอบ คืนหลังความผิดหวัง หรือเช้าวันที่ใครสักคนต้องการเหตุผลเพียงข้อเดียวในการลุกขึ้นสู้ต่อ'
    ],
    callouts: [
      {
        title: 'ICYMI: เบื้องหลังแรงบันดาลใจของคำสัญญาผ่านนิ้วก้อย',
        body: '“ฉันอยากให้เธอเป็นแสงสว่างของตัวเองนะ แม้ในวันที่เธอรู้สึกว่าทุกอย่างพังทลายลง ขอให้รู้ว่าเธอยังมีค่าและงดงามเสมอ”'
      }
    ],
    bulletHighlights: [
      {
        bold: 'เสียงกีตาร์เรียบง่าย:',
        text: 'เลือกใช้เครื่องดนตรีเพียงไม่กี่ชิ้นเพื่อให้เสียงร้องและลมหายใจถ่ายทอดอารมณ์ได้ใกล้ชิดที่สุด'
      },
      {
        bold: 'นิ้วก้อยกับคำมั่นสัญญา:',
        text: 'ภาพจำของการเกี่ยวก้อยกลายเป็นสัญลักษณ์แห่งการดูแลหัวใจของตัวเองอย่างไม่ทอดทิ้งกัน'
      }
    ]
  },
  {
    id: 'story-jimin',
    title: 'พัคจีมิน — เสน่ห์ที่ไม่สิ้นสุดของ ความอ่อนโยน และ ความมุ่งมั่น',
    category: 'THE STORY',
    author: 'iamlucky23',
    date: 'November 25, 2023',
    readTime: '6 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    artworkVariant: 'prism',
    accentTone: '#C084FC',
    heroBgText: 'JIMIN',
    leadHeading: 'สองขั้วที่ดูขัดแย้งแต่หลอมรวมเป็นความงดงามบนเวทีและนอกเวทีของ พัคจีมิน',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'สองขั้วที่ดูขัดแย้งแต่หลอมรวมเป็นความงดงามบนเวทีและนอกเวทีของ พัคจีมิน',
    body: [
      'เบื้องหลังท่วงท่าการเต้นที่ทรงพลังและเฉียบคมคือความทุ่มเทฝึกซ้อมนับพันชั่วโมง ควบคู่ไปกับความใส่ใจรายละเอียดเล็กๆ น้อยๆ ที่มีต่อเพื่อนร่วมวงและผู้คนรอบข้างเสมอ',
      'บนเวที พัคจีมินสามารถสะกดสายตาผู้ชมนับหมื่นด้วยเส้นสายการเคลื่อนไหวที่ผสานศิลปะร่วมสมัยเข้ากับความดุดันของสตรีทแดนซ์ ทว่าเมื่อไฟสปอตไลต์ดับลง เขากลับเป็นคนแรกที่คอยถามไถ่ความรู้สึกของคนรอบตัวด้วยรอยยิ้มอันอบอุ่น',
      'สมดุลระหว่างความเข้มงวดกับตัวเองและความอ่อนโยนต่อผู้อื่นนี้เอง ที่ทำให้การเดินทางในฐานะศิลปินของเขามีเอกลักษณ์และน่าค้นหาอยู่เสมอ'
    ],
    callouts: [
      {
        title: 'ICYMI: เสียงสะท้อนจากห้องซ้อมถึงเวทีระดับโลก',
        body: '“ทุกหยดเหงื่อในห้องซ้อมไม่ได้มีไว้เพื่อพิสูจน์ว่าผมเก่งกว่าใคร แต่มีไว้เพื่อให้คนดูเห็นว่าผมเคารพเวทีและเคารพความรักของทุกคนมากแค่ไหน”'
      }
    ]
  },
  {
    id: 'story-wembley',
    title: 'ครบรอบ 3 ปี กับการสร้างประวัติศาสตร์ของ BTS ณ Wembley Stadium',
    category: 'THE STORY',
    author: 'safiara',
    date: 'June 1, 2022',
    readTime: '5 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    artworkVariant: 'monolith',
    accentTone: '#A78BFA',
    heroBgText: 'WEMBLEY',
    leadHeading: 'ความทรงจำแห่งค่ำคืนที่ Young Forever ดังกึกก้องทั่วสนามกีฬาเวมบลีย์ สหราชอาณาจักร',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'ความทรงจำแห่งค่ำคืนที่ Young Forever ดังกึกก้องทั่วสนามกีฬาเวมบลีย์ สหราชอาณาจักร',
    body: [
      'วินาทีที่แฟนคลับนับหมื่นร่วมกันร้องเพลง Young Forever เป็นเซอร์ไพรส์บนเวทีเวมบลีย์ กลายเป็นภาพจำที่สะท้อนว่าดนตรีไม่เคยมีพรมแดนด้านภาษา',
      'แสงจากอาร์มี่บอมบ์กว่าหกหมื่นดวงที่ส่องสว่างท่ามกลางอากาศเย็นของกรุงลอนดอน ไม่ได้เป็นเพียงฉากหลังอันงดงาม หากแต่คือบทพิสูจน์ว่ากลุ่มเด็กหนุ่มจากค่ายเล็กๆ ได้เดินมาถึงจุดศูนย์กลางของหน้าประวัติศาสตร์ดนตรีโลกแล้วอย่างสมภาคภูมิ'
    ],
    callouts: [
      {
        title: 'ICYMI: ค่ำคืนที่เสียงร้องของแฟนคลับเปลี่ยนประวัติศาสตร์สเตเดียม',
        body: 'เสียงประสานเพลง Young Forever จากผู้ชมทั้งสนามทำเอาสมาชิกบนเวทีกลั้นน้ำตาไว้ไม่อยู่ และกลายเป็นหนึ่งในโมเมนต์ที่น่าจดจำที่สุดตลอดกาล'
      }
    ]
  }
];

export const STORY_ARCHIVE_LIST: EditorialEntry[] = [
  {
    id: 'list-story-born-singer',
    title: 'Born Singer จากจุดเริ่มต้นสู่แรงบันดาลใจให้เรากล้าเป็นตัวของตัวเองอย่างมีคุณค่า',
    category: 'THE STORY',
    author: 'iamlucky23',
    date: 'June 18, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    heroBgText: 'BORN SINGER',
    leadHeading: 'บทเพลงแรกๆ ที่บันทึกหยาดเหงื่อและความฝันจากห้องซ้อมเล็กๆ สู่หัวใจผู้ฟังนับล้าน',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'บทเพลงแรกๆ ที่บันทึกหยาดเหงื่อและความฝันจากห้องซ้อมเล็กๆ สู่หัวใจผู้ฟังนับล้าน',
    body: [
      'Born Singer คือเครื่องเตือนใจว่าทุกจุดเริ่มต้นที่ซื่อสัตย์ย่อมมีคุณค่าเสมอ แม้ในวันที่ยังไม่มีใครรู้จักชื่อของพวกเขาบนหน้าสื่อหลักเลยก็ตาม',
      'เนื้อร้องแต่ละท่อนเปรียบเสมือนไดอารี่ที่เขียนขึ้นหลังการแสดงแรกๆ เพื่อสารภาพทั้งความตื่นเต้น ความกลัว และคำขอบคุณต่อคนที่เชื่อมั่นในตัวพวกเขาตั้งแต่วันแรก',
      'เมื่อเวลาผ่านไปเกือบทศวรรษ การนำบทเพลงนี้กลับมาบรรจุอย่างเป็นทางการในอัลบั้ม Proof จึงเป็นเสมือนการกอดปลอบตัวตนในอดีตด้วยความภาคภูมิใจ'
    ],
    callouts: [
      {
        title: 'ICYMI: ทำไม Born Singer จึงยังสั่นสะเทือนหัวใจผู้ฟังเสมอ',
        body: '“ผมเกิดมาเป็นนักร้อง อาจช้ากว่าคนอื่นไปบ้าง แต่ความจริงใจที่ผมร้องออกไปไม่เคยเป็นสองรองใคร”'
      }
    ]
  },
  {
    id: 'list-story-2025',
    title: 'BTS กำลังมุ่งหน้าสู่ปี 2025 อย่างไร',
    category: 'THE STORY',
    author: 'toei',
    date: 'November 23, 2023',
    readTime: '6 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    heroBgText: 'BTS 2025',
    leadHeading: 'วิเคราะห์ทิศทางและก้าวสำคัญของ BTS ในช่วงการเติบโตบทใหม่',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'วิเคราะห์ทิศทางและก้าวสำคัญของ BTS ในช่วงการเติบโตบทใหม่',
    body: [
      'เรื่องราวของการเตรียมพร้อมและพัฒนาการทางศิลปะของสมาชิกทั้ง 7 คนในช่วงเวลาแห่งการค้นหาตัวตน การเดินทางเดี่ยวทำให้ทุกคนได้ลับคมทักษะทั้งการแต่งเพลง การผลิต และการสื่อสารบนเวที',
      'เมื่อถึงกำหนดเวลากลับมารวมตัวกันอีกครั้ง ประสบการณ์อันหลากหลายเหล่านี้จะกลายเป็นพลังขับเคลื่อนสำคัญที่พาวงการดนตรีโลกก้าวไปสู่มิติใหม่'
    ],
    callouts: [
      {
        title: 'ICYMI: บทสรุปของเส้นทางคู่ขนานตลอดช่วงเปลี่ยนผ่าน',
        body: 'ทุกผลงานเดี่ยวไม่ใช่การแยกทาง แต่คือการสะสมเรื่องราวบทใหม่เพื่อกลับมาเล่าต่อร่วมกันบนเวทีใหญ่ที่สุด'
      }
    ]
  },
  {
    id: 'list-story-spring-day',
    title: 'แด่ผู้สูญเสียทุกคนบนยุคสมัยของเรา',
    category: 'THE STORY',
    author: 'toei',
    date: 'October 14, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    artworkVariant: 'waves',
    accentTone: '#60A5FA',
    heroBgText: 'SPRING DAY',
    leadHeading: 'ถ้อยคำปลอบประโลมผ่านบทเพลงฤดูใบไม้ผลิที่อยู่เคียงข้างผู้คนในวันที่ใจสูญเสีย',
    inlineImage: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'ถ้อยคำปลอบประโลมผ่านบทเพลงฤดูใบไม้ผลิที่อยู่เคียงข้างผู้คนในวันที่ใจสูญเสีย',
    body: [
      'Spring Day ไม่ใช่เพียงเพลงแห่งการรอคอย แต่คือพื้นที่พักพิงของความคิดถึงและการเยียวยาในยุคสมัยที่เราต่างก้าวผ่านความเปลี่ยนแปลง',
      'ทุกถ้อยคำที่เอ่ยถึงเกล็ดหิมะและฤดูหนาวอันยาวนานไม่ได้เร่งรัดให้ใครต้องลืมความเจ็บปวด หากแต่คอยกระซิบว่าไม่ว่าคืนวันจะเหน็บหนาวเพียงใด เช้าวันใหม่ของฤดูใบไม้ผลิจะเดินทางมาถึงเสมอ'
    ],
    callouts: [
      {
        title: 'ICYMI: ความหมายของความคิดถึงที่กลายเป็นแสงสว่าง',
        body: '“จนกว่าดอกไม้จะผลิบานอีกครั้ง ช่วยอยู่ตรงนั้นอีกสักหน่อยได้ไหม…” คือคำอธิษฐานที่เชื่อมต่อผู้คนต่างภาษาไว้ด้วยความเห็นอกเห็นใจ'
      }
    ]
  },
  {
    id: 'list-story-agust-d',
    title: 'ด้วยรัก จาก Agust D',
    category: 'THE STORY',
    author: 'toei',
    date: 'September 12, 2023',
    readTime: '6 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    heroBgText: 'AGUST D',
    leadHeading: 'จดหมายเสียงเพลงจาก D-DAY ที่เปลี่ยนบาดแผลให้กลายเป็นความเข้าใจและความอ่อนโยน',
    inlineImage: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'จดหมายเสียงเพลงจาก D-DAY ที่เปลี่ยนบาดแผลให้กลายเป็นความเข้าใจและความอ่อนโยน',
    body: [
      'เบื้องหลังความตรงไปตรงมาและจังหวะดุดันของ Agust D คือความปรารถนาดีที่อยากให้ทุกคนกล้าปล่อยวางอดีตและรักปัจจุบันของตัวเอง',
      'ไตรภาคจาก Agust D ถึง D-2 และ D-DAY แสดงให้เห็นพัฒนาการของศิลปินที่เดินทางจากความโกรธและความเจ็บปวด มาสู่การให้อภัย การยอมรับ และความสงบใจในท้ายที่สุด'
    ],
    callouts: [
      {
        title: 'ICYMI: Future’s gonna be okay',
        body: '“ไม่ว่าวันนี้จะหนักหนาแค่ไหน ขอให้เชื่อว่าในวันข้างหน้า ทุกอย่างจะผ่านไปได้ด้วยดีเสมอ”'
      }
    ]
  },
  {
    id: 'list-story-army',
    title: 'ARMY คนธรรมดาที่มีพลังอัศจรรย์ในตัวเอง',
    category: 'THE STORY',
    author: 'iamlucky23',
    date: 'August 20, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    artworkVariant: 'prism',
    accentTone: '#A78BFA',
    heroBgText: 'ARMY LEGACY',
    leadHeading: 'พลังแห่งการรวมตัวของคนธรรมดาที่สร้างความเปลี่ยนแปลงระดับโลก',
    inlineImage: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'พลังแห่งการรวมตัวของคนธรรมดาที่สร้างความเปลี่ยนแปลงระดับโลก',
    body: [
      'การเดินทางของแฟนคลับที่ไม่ใช่เพียงผู้เฝ้ามอง แต่คือผู้ร่วมสร้างความหมายและส่งต่อความรักสู่สังคมในหลากหลายรูปแบบ ทั้งการแปลภาษา การระดมทุนเพื่อการกุศล และการสร้างเครือข่ายช่วยเหลือกันในชีวิตประจำวัน',
      'จากเสียงของคนธรรมดาในห้องเล็กๆ เมื่อรวมตัวกันด้วยความปรารถนาดี จึงก่อเกิดเป็นพลังทางวัฒนธรรมที่เปลี่ยนภาพจำของคำว่าแฟนคลับไปตลอดกาล'
    ],
    callouts: [
      {
        title: 'ICYMI: One In An ARMY',
        body: 'ทุกก้าวเล็กๆ ของผู้คนนับล้านพิสูจน์ว่าความรักต่อดนตรีสามารถแปรเปลี่ยนเป็นการลงมือทำที่จับต้องได้จริง'
      }
    ]
  }
];

export const CRITIC_FEATURE: EditorialEntry = {
  id: 'critic-kpop-taboo',
  title: 'ฝ่าทำลายข้อต้องห้ามในวงการ K-Pop — BTS รวมกลุ่มก้อนคอมมูนิตี้ระดับโลกขึ้นมาได้อย่างไร',
  category: 'THE CRITIC',
  author: 'CANDY',
  date: 'September 17, 2023',
  readTime: '8 min read',
  image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
  excerpt:
    'BTS แตะประเด็นต้องห้าม เช่น การเหยียดเชื้อชาติ และสิทธิของกลุ่ม LGBTQ+ เพื่อส่งสารทางสังคมและการเมือง ดนตรีเป็นเครื่องมือที่ศิลปินใช้ถ่ายทอดสารทางสังคม เห็นได้จากผลงานตลอดทศวรรษที่ผ่านมา',
  body: [
    'BTS แตะประเด็นต้องห้าม เช่น การเหยียดเชื้อชาติ สุขภาพจิต แรงกดดันในระบบการศึกษา และสิทธิของกลุ่ม LGBTQ+ เพื่อส่งสารทางสังคมและการเมืองอย่างต่อเนื่องตั้งแต่ยุคเดบิวต์',
    'ดนตรีเป็นเครื่องมือที่ศิลปินใช้ถ่ายทอดสารทางสังคม ทำให้ผู้ฟังจากต่างวัฒนธรรมไม่ได้มองเห็นแค่ภาพลักษณ์ของไอดอล หากแต่สัมผัสถึงความเป็นมนุษย์ที่มีความกังวล ความโกรธ และความหวังไม่ต่างจากตนเอง',
    'ด้วยเหตุนี้ ชุมชนแฟนคลับจึงไม่เพียงก่อตัวขึ้นจากความชื่นชอบในผลงาน แต่ยังผูกโยงกันด้วยค่านิยมร่วมเรื่องความเท่าเทียม การยอมรับความแตกต่าง และการสนับสนุนซึ่งกันและกันข้ามพรมแดน'
  ]
};

export const CRITIC_INTERVIEW_ITEMS: EditorialEntry[] = [
  CRITIC_FEATURE,
  {
    id: 'critic-paved-the-way',
    title: 'BTS ปูทาง — BTS paved the way',
    category: 'THE CRITIC',
    author: 'CANDY',
    date: 'September 16, 2023',
    readTime: '6 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    excerpt:
      'เหตุใดประโยคนี้จึงไม่ใช่เพียงคำกล่าวอ้างของแฟนคลับ แต่คือข้อเท็จจริงเชิงโครงสร้างของอุตสาหกรรมดนตรีโลก',
    body: [
      'การเปิดประตูสู่ชาร์ตบิลบอร์ด เวทีแกรมมี่ และตลาดสเตเดียมในตะวันตกของ BTS ได้เปลี่ยนทัศนคติของสื่อกระแสหลักที่มีต่อศิลปินเอเชียและบทเพลงที่ไม่ใช่ภาษาอังกฤษไปอย่างถาวร'
    ]
  },
  {
    id: 'interview-jin-heart',
    title: 'ดนตรีจากหัวใจที่บริสุทธิ์ตลอดไป Jin',
    category: 'THE INTERVIEW',
    author: 'CANDY',
    date: 'November 25, 2022',
    readTime: '7 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'บทสัมภาษณ์และเบื้องหลังการทำงานร่วมกันในเพลง The Astronaut ที่ถ่ายทอดความจริงใจอันเป็นเอกลักษณ์ของคิมซอกจิน',
    body: [
      'ความเรียบง่ายและจริงใจคือหัวใจสำคัญในเสียงร้องของจิน ที่สามารถถ่ายทอดความโศกเศร้าและความอบอุ่นไปพร้อมกันได้ในลมหายใจเดียว'
    ]
  },
  {
    id: 'critic-once-in-generation',
    title: 'BTS กับโอกาสเพียงครั้งเดียวของเกาหลีใต้ในยุคนี้',
    category: 'THE CRITIC',
    author: 'CANDY',
    date: 'October 23, 2022',
    readTime: '6 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'grid',
    accentTone: '#A855F7',
    excerpt:
      'บทวิเคราะห์มุมมองทางวัฒนธรรมและซอฟต์พาวเวอร์ที่เกิดขึ้นจากความสามารถและเอกลักษณ์เฉพาะตัวของศิลปิน',
    body: [
      'ความสำเร็จระดับปรากฏการณ์ของ BTS ไม่สามารถลอกเลียนแบบได้ด้วยสูตรสำเร็จทางอุตสาหกรรม หากแต่เกิดจากเคมี ความซื่อสัตย์ และจังหวะเวลาทางประวัติศาสตร์'
    ]
  },
  {
    id: 'interview-jungkook-voice',
    title: 'ธรรมชาติปรุงสิ่งใดลงไปในเสียงและหัวใจของ Jung Kook?',
    category: 'THE INTERVIEW',
    author: 'CANDY',
    date: 'August 5, 2022',
    readTime: '6 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'waves',
    accentTone: '#C084FC',
    excerpt:
      'เจาะลึกเนื้อเสียงและจริตการร้องเพลงที่เปี่ยมด้วยอารมณ์และความละเมียดละไมของจองกุก',
    body: [
      'เสียงของจองกุกมีความใสกระจ่างแต่แฝงพลังสั่นสะเทือนทางอารมณ์ ทำให้ทุกโน้ตที่ร้องออกมามีชีวิตชีวาและเข้าถึงความรู้สึกของผู้ฟังได้ในทันที'
    ]
  },
  {
    id: 'critic-jack-in-the-box',
    title: 'รีวิว Jack in The Box อันเลอค่าระดับห้าดาว ★★★★★',
    category: 'THE CRITIC',
    author: 'CANDY',
    date: 'July 16, 2022',
    readTime: '5 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'prism',
    accentTone: '#BA86FB',
    excerpt:
      'คำวิจารณ์จาก NME ที่ยกย่องอัลบั้มเดี่ยวชุดแรกของ j-hope ในความกล้าฉีกภาพจำและสำรวจด้านมืดของจิตใจ',
    body: [
      'Jack in The Box พิสูจน์ให้เห็นถึงวิสัยทัศน์ทางดนตรีอันเฉียบคมของ j-hope ผ่านโทนเพลงโอลด์สคูลฮิปฮอปที่ดิบ เท่ และซื่อสัตย์ต่อความทะเยอทะยานของศิลปิน'
    ]
  },
  {
    id: 'critic-political-rumor',
    title: 'มูลเหตุข่าวลือความไม่ลงรอยระหว่างผู้นำเกาหลีใต้รายใหม่กับ BTS',
    category: 'THE CRITIC',
    author: 'CANDY',
    date: 'July 10, 2022',
    readTime: '5 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#8B5CF6',
    excerpt:
      'สรุปบริบทข่าวและจุดยืนของการแยกบทบาททางศิลปวัฒนธรรมออกจากวาระทางการเมือง',
    body: [
      'ทำความเข้าใจประเด็นถกเถียงสาธารณะในเกาหลีใต้เกี่ยวกับบทบาทของศิลปินระดับโลกและขอบเขตของการสนับสนุนจากภาครัฐ'
    ]
  },
  {
    id: 'interview-rm-indigo',
    title: '“บทบันทึกสีครามในวัยยี่สิบปลาย” — RM กับนิทรรศการทางเสียงใน Indigo',
    category: 'THE INTERVIEW',
    author: 'CANDY',
    date: 'December 8, 2022',
    readTime: '7 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt:
      'บทสนทนาว่าด้วยศิลปะ งานจิตรกรรม ความทรงจำ และการปลดเปลื้องตัวตนในอัลบั้มเดี่ยวชุดแรกของคิมนัมจุน',
    body: [
      'Indigo เปรียบเสมือนพิพิธภัณฑ์ส่วนตัวที่นัมจุนเปิดให้ผู้ฟังเดินชมความสับสนและความสงบงามของการเติบโตในวัยผู้ใหญ่'
    ]
  }
];

export const ALL_THINGS_BTS_ITEMS: EditorialEntry[] = [
  {
    id: 'all-venewlive-faq',
    title: 'รวม FAQ เกี่ยวกับการสตรีมคอนเสิร์ตออนไลน์บน Venewlive',
    category: 'HOW TO',
    author: 'CANDY',
    date: 'November 13, 2021',
    readTime: '4 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'grid',
    accentTone: '#BA86FB',
    excerpt: 'คู่มือการตรวจสอบโค้ด การเลือกความละเอียด Multi-view และวิธีแก้ปัญหาเบื้องต้นระหว่างรับชมสตรีมสด',
    body: [
      'รวบรวมคำถามที่พบบ่อยที่สุดสำหรับผู้ที่เตรียมรับชมคอนเสิร์ตออนไลน์ผ่านแพลตฟอร์ม Venewlive ตั้งแต่ขั้นตอนการ Redeem โค้ดบัตร การสลับมุมกล้อง ไปจนถึงการตั้งค่าอุปกรณ์ให้ลื่นไหล'
    ]
  },
  {
    id: 'all-jtbc-vpn',
    title: 'วิธีต่อ VPN (เกาหลี) ดูช่อง JTBC ฟรีบนแอปฯ JTBC NOW',
    category: 'HOW TO',
    author: 'CANDY',
    date: 'September 30, 2021',
    readTime: '3 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'waves',
    accentTone: '#A78BFA',
    excerpt: 'ขั้นตอนการตั้งค่าการรับชมรายการวาไรตี้และสเตจพิเศษแบบถูกลิขสิทธิ์จากเกาหลีใต้',
    body: [
      'แนะนำวิธีเชื่อมต่อเซิร์ฟเวอร์เกาหลีอย่างปลอดภัยและเสถียรเพื่อรับชมรายการออกอากาศสดทางช่อง JTBC ผ่านแอปพลิเคชันทางการ'
    ]
  },
  {
    id: 'all-weverse-event',
    title: 'วิธีลงชื่อ อีเวนต์ Weverse สำหรับแฟนคลับออฟฟิเชียล',
    category: 'HOW TO',
    author: 'CANDY',
    date: 'July 29, 2021',
    readTime: '4 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'prism',
    accentTone: '#C084FC',
    excerpt: 'เช็กลิสต์การกรอกข้อมูลให้ถูกต้องตามบัตรประชาชน/พาสปอร์ต เพื่อไม่ให้พลาดสิทธิ์ร่วมงานสำคัญ',
    body: [
      'อธิบายทุกขั้นตอนของการกดลงทะเบียน Event บน Weverse อย่างละเอียด พร้อมจุดที่มักเกิดความผิดพลาดเรื่องรูปแบบชื่อ-นามสกุลและเวลาเซิร์ฟเวอร์'
    ]
  },
  {
    id: 'all-letter-festa',
    title: 'จดหมายจาก BTS ถึง ARMY ในวาระครบรอบเดบิวต์ 13 มิถุนายน',
    category: 'THE LETTER',
    author: 'CANDY',
    date: 'June 13, 2024',
    readTime: '5 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'monolith',
    accentTone: '#BA86FB',
    excerpt: 'คำแปลจดหมายลายมือจากสมาชิกทั้ง 7 คนที่ส่งมอบความรักและความคิดถึงในวันครบรอบ',
    body: [
      'ถ้อยคำจากใจที่สมาชิกเขียนถึงแฟนคลับในทุกปีของ FESTA สะท้อนความผูกพันที่ไม่เคยจางหายไม่ว่าจะอยู่ในช่วงเวลาใด'
    ]
  },
  {
    id: 'all-letter-jin-return',
    title: 'จดหมายฉบับแรกจากจินหลังปลดประจำการ: “ขอบคุณที่รอคอยกันเสมอนะ”',
    category: 'THE LETTER',
    author: 'CANDY',
    date: 'June 12, 2024',
    readTime: '4 min read',
    image: '/src/assets/images/interview_music_studio_1797353477597.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'ถ้อยคำอบอุ่นและอารมณ์ขันของพี่ใหญ่แห่ง BTS ในวินาทีที่ได้กลับมาโอบกอดแฟนคลับอีกครั้ง',
    body: [
      'บันทึกข้อความความรู้สึกแรกในวันที่จินกลับมายืนอยู่ต่อหน้าแฟนคลับในงานกอด 1,000 คนกลางกรุงโซล'
    ]
  },
  {
    id: 'all-letter-suga-dday',
    title: 'บันทึกท้ายทัวร์จาก SUGA: “เรามาเดินบนเส้นทางนี้ด้วยกันต่อไปอีกนานแสนนานเถอะ”',
    category: 'THE LETTER',
    author: 'CANDY',
    date: 'August 6, 2023',
    readTime: '4 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'ข้อความอำลาชั่วคราวหลังปิดม่านเวิลด์ทัวร์ D-DAY ณ KSPO DOME ที่เต็มไปด้วยความจริงใจ',
    body: [
      'ความรู้สึกซื่อตรงที่ชูก้าส่งต่อถึงผู้ฟังในคืนสุดท้ายของคอนเสิร์ตเดี่ยว พร้อมคำสัญญาแห่งการพบกันใหม่'
    ]
  },
  {
    id: 'all-anniversary-archive',
    title: 'FESTA Archive: บันทึกเรื่องราววันครบรอบเดบิวต์ตลอดทศวรรษ',
    category: 'BTS ANNIVERSARY',
    author: 'CANDY',
    date: 'June 13, 2023',
    readTime: '6 min read',
    image: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'vinyl',
    accentTone: '#A855F7',
    excerpt: 'รวมภาพถ่ายครอบครัว เพลงพิเศษ และบทสัมภาษณ์ประจำเทศกาล FESTA ตั้งแต่ปี 2014',
    body: [
      'ย้อนมองพัฒนาการของเทศกาลประจำปีที่ BTS มอบเป็นของขวัญให้แฟนคลับทุกเดือนมิถุนายนตลอดสิบกว่าปี'
    ]
  },
  {
    id: 'all-anniversary-take-two',
    title: 'Take Two — บทเพลงฉลองครบรอบ 10 ปีที่บอกเล่าคำว่า “เรา” ในบทถัดไป',
    category: 'BTS ANNIVERSARY',
    author: 'CANDY',
    date: 'June 9, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'เบื้องหลังการถ่ายทอดความขอบคุณที่มีต่อการเดินทางตลอดสิบปีแรกและคำมั่นต่อสิบปีข้างหน้า',
    body: [
      'Take Two ทำหน้าที่เหมือนสะพานเชื่อมต่อระหว่างอดีตที่งดงามกับบทที่สองที่ทั้งศิลปินและแฟนคลับกำลังก้าวเดินไปด้วยกัน'
    ]
  },
  {
    id: 'all-anniversary-borahaefest',
    title: 'ค่ำคืนสีม่วงริมแม่น้ำฮัน: เก็บตกเทศกาลฉลองทศวรรษที่ Yeouido',
    category: 'BTS ANNIVERSARY',
    author: 'CANDY',
    date: 'June 17, 2023',
    readTime: '4 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'บรรยากาศการแปรเปลี่ยนกรุงโซลเป็นสีม่วงทั้งเมืองพร้อมพลุเฉลิมฉลองสุดอลังการ',
    body: [
      'ผู้คนนับแสนหลั่งไหลสู่ริมแม่น้ำฮันเพื่อร่วมเฉลิมฉลองการเดินทางสิบปีของ BTS ผ่านนิทรรศการและดนตรีใต้แสงดาว'
    ]
  },
  {
    id: 'all-kpop-scene',
    title: 'พลวัตใหม่ของคอนเสิร์ตสเตเดียมในอุตสาหกรรม K-POP ร่วมสมัย',
    category: 'IN K-POP SCENE',
    author: 'CANDY',
    date: 'August 19, 2022',
    readTime: '5 min read',
    image: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    artworkVariant: 'grid',
    accentTone: '#8B5CF6',
    excerpt: 'การยกระดับมาตรฐานงานแสดงสด ระบบซิงโครไนซ์แท่งไฟ และประสบการณ์ร่วมของผู้ชม',
    body: [
      'วิเคราะห์เบื้องหลังเทคโนโลยีและการออกแบบประสบการณ์คอนเสิร์ตยุคใหม่ที่เปลี่ยนผู้ชมให้เป็นส่วนหนึ่งของงานศิลปะบนเวที'
    ]
  },
  {
    id: 'all-kpop-narrative',
    title: 'Storytelling Album: เมื่ออัลบั้มเพลงกลายเป็นวรรณกรรมร่วมสมัย',
    category: 'IN K-POP SCENE',
    author: 'CANDY',
    date: 'May 14, 2023',
    readTime: '5 min read',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'วิธีที่ศิลปิน K-POP รุ่นใหม่หยิบยืมปรัชญาและโครงสร้างวรรณกรรมมาเล่าเรื่องผ่านเสียงเพลง',
    body: [
      'การร้อยเรียงคอนเซปต์ตั้งแต่วงดนตรีต้นแบบอย่าง BTS ได้เปิดพื้นที่ให้การออกแบบอัลบั้มกลายเป็นงานศิลปะเชิงแนวคิดที่ลึกซึ้งยิ่งขึ้น'
    ]
  },
  {
    id: 'all-kpop-global-charts',
    title: 'จากชาร์ตเพลงท้องถิ่นสู่เวทีโลก: บทเรียนการเปลี่ยนผ่านของดนตรีเอเชีย',
    category: 'IN K-POP SCENE',
    author: 'CANDY',
    date: 'March 2, 2024',
    readTime: '6 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'มองการปรับโครงสร้างอุตสาหกรรมสตรีมมิงและการตลาดเพลงข้ามพรมแดนในทศวรรษใหม่',
    body: [
      'บทเพลงที่ไม่จำกัดอยู่แค่ภาษาอังกฤษกำลังกลายเป็นกระแสหลักของโลกดนตรีอย่างเต็มภาคภูมิ'
    ]
  }
];

export const LITERATURE_ITEMS: EditorialEntry[] = [
  {
    id: 'lit-beyond-the-story',
    title: 'Beyond the Story: 10-Year Record of BTS',
    category: 'BTS-related',
    author: 'Kang Myeongseok & BTS',
    date: 'Edition Archive',
    readTime: 'Book Review',
    image: '/src/assets/images/literature_book_cover_1797353479129.jpg',
    tags: ['BTS-related', 'Documentary'],
    excerpt: 'บันทึกประวัติศาสตร์ 10 ปีฉบับทางการที่เล่าเรื่องราวเบื้องหลัง ความเจ็บปวด และการเติบโตอย่างไม่ปรุงแต่ง',
    body: [
      'หนังสือบันทึกความทรงจำตลอดทศวรรษแรกของ BTS ผ่านคำบอกเล่าโดยตรงของสมาชิกทั้ง 7 คนและการเรียบเรียงของคังมยองซอก พาผู้อ่านย้อนไปเห็นจุดเริ่มต้นในห้องซ้อมใต้ดินจนถึงเวทีโลก'
    ]
  },
  {
    id: 'lit-bts-odyssey',
    title: 'BTS Odyssey : เส้นทางกอดใจไปกับบังทัน',
    category: 'Essay',
    author: 'Translated Literature',
    date: 'Edition Archive',
    readTime: 'Book Review',
    artworkVariant: 'book',
    accentTone: '#BA86FB',
    tags: ['BTS-related', 'Essay', 'Psychology & Self-Help'],
    excerpt: 'ความเรียงและจิตวิทยาการเยียวยาใจผ่านจักรวาลบทเพลงของ BTS',
    body: [
      'สำรวจแนวคิดทางจิตวิทยาของคาร์ล ยุง ที่สอดแทรกอยู่ในอัลบั้ม Map of the Soul พร้อมชวนผู้อ่านโอบกอดเงาในใจของตัวเองอย่างเข้าใจ'
    ]
  },
  {
    id: 'lit-kpop-stage-secret',
    title: 'ความลับหลังสเตจคอนเสิร์ต K-POP',
    category: 'Documentary',
    author: 'Production Monograph',
    date: 'Edition Archive',
    readTime: 'Book Review',
    artworkVariant: 'monolith',
    accentTone: '#A78BFA',
    tags: ['Documentary'],
    excerpt: 'สารคดีเบื้องหลังทีมงานแสง สี เสียง และผู้กำกับเวทีที่สร้างปรากฏการณ์โชว์ระดับโลก',
    body: [
      'เปิดม่านการทำงานของทีมงานเบื้องหลังที่เนรมิตคอนเสิร์ตสเตเดียมให้สมบูรณ์แบบในทุกวินาที'
    ]
  },
  {
    id: 'lit-bts-the-review',
    title: 'BTS The Review : วิเคราะห์ความสำเร็จของบีทีเอส',
    category: 'Essay',
    author: 'Kim Youngdae',
    date: 'Edition Archive',
    readTime: 'Book Review',
    artworkVariant: 'grid',
    accentTone: '#C084FC',
    tags: ['BTS-related', 'Essay'],
    excerpt: 'บทวิจารณ์ดนตรีเชิงวิชาการที่เจาะลึกอัลบั้มและวิธีคิดทางศิลปะของ BTS อย่างรอบด้าน',
    body: [
      'นักวิจารณ์ดนตรีคิมยองแดพาวิเคราะห์โครงสร้างเพลง เนื้อหา และการสื่อสารทางวัฒนธรรมที่ทำให้ BTS แตกต่างและยืนหยัดอย่างสง่างาม'
    ]
  },
  {
    id: 'lit-i-am-bts',
    title: 'I AM BTS (Thai Edition)',
    category: 'Psychology & Self-Help',
    author: 'Thai Translation Series',
    date: 'Edition Archive',
    readTime: 'Book Review',
    artworkVariant: 'waves',
    accentTone: '#BA86FB',
    tags: ['BTS-related', 'Psychology & Self-Help', 'Fiction'],
    excerpt: 'ถอดรหัสปรัชญาการใช้ชีวิต ความอดทน และการรักตัวเองจากเรื่องราวของศิลปิน',
    body: [
      'รวบรวมมุมมองสร้างแรงบันดาลใจและบทสนทนาที่ช่วยประคองหัวใจในวันที่ต้องเผชิญกับความไม่แน่นอนของชีวิต'
    ]
  }
];

export const BTS_SPEECHES: EditorialEntry[] = [
  {
    id: 'speech-un-2021',
    title: 'สุนทรพจน์ BTS ณ สมัชชาใหญ่สหประชาชาติ UNGA (SDG Moment 2021)',
    category: 'สุนทรพจน์ BTS',
    author: 'BTS · PRIZE FOR DICE Archive',
    date: 'September 20, 2021',
    readTime: '6 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    heroBgText: 'UNGA 2021',
    leadHeading: '"เราไม่ใช่คนรุ่นที่สูญหาย (Lost Generation) แต่คือคนรุ่นที่พร้อมจะต้อนรับการเปลี่ยนแปลง (Welcome Generation)"',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: '"เราไม่ใช่คนรุ่นที่สูญหาย (Lost Generation) แต่คือคนรุ่นที่พร้อมจะต้อนรับการเปลี่ยนแปลง (Welcome Generation)"',
    body: [
      'คำกล่าวของสมาชิก BTS ทั้ง 7 คนบนเวทีองค์การสหประชาชาติ ท่ามกลางสถานการณ์การเปลี่ยนแปลงของโลก เพื่อส่งกำลังใจให้คนหนุ่มสาวก้าวต่อไปข้างหน้าอย่างมีความหวังและไม่ยอมแพ้ต่อข้อจำกัดชั่วคราว',
      '"มีบางครั้งที่เรารู้สึกเหมือนโลกหยุดหมุน แต่เราเชื่อว่าทุกทางเลือกที่เราตัดสินใจคือจุดเริ่มต้นของการเปลี่ยนแปลง ไม่ใช่จุดจบ โลกใบนี้ไม่ได้หยุดอยู่กับที่ หากกำลังเคลื่อนไปข้างหน้าพร้อมกับพวกเราทุกคน"'
    ],
    callouts: [
      {
        title: 'ICYMI: Welcome Generation',
        body: 'แทนที่จะหวาดกลัวต่อความไม่แน่นอน คนรุ่นใหม่กำลังเรียนรู้วิธีปรับตัว สร้างโอกาส และเชื่อมโยงผู้คนเข้าด้วยกันด้วยความเข้าใจ'
      }
    ]
  },
  {
    id: 'speech-unicef-2018',
    title: 'สุนทรพจน์ RM ณ UNICEF Generation Unlimited — "Speak Yourself" (2018)',
    category: 'สุนทรพจน์ BTS',
    author: 'RM · PRIZE FOR DICE Archive',
    date: 'September 24, 2018',
    readTime: '5 min read',
    image: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    heroBgText: 'SPEAK YOURSELF',
    leadHeading: '"ไม่ว่าคุณจะเป็นใคร มาจากไหน สีผิวใด หรือเพศสภาพใด จงเปล่งเสียงของตัวคุณเองออกมา (Speak Yourself)"',
    inlineImage: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: '"ไม่ว่าคุณจะเป็นใคร มาจากไหน สีผิวใด หรือเพศสภาพใด จงเปล่งเสียงของตัวคุณเองออกมา (Speak Yourself)"',
    body: [
      'สุนทรพจน์ประวัติศาสตร์ที่ RM แบ่งปันเรื่องราวความสับสนในวัยเยาว์และการเรียนรู้ที่จะรักตัวเองผ่านแคมเปญ Love Myself ร่วมกับ UNICEF ณ สำนักงานใหญ่องค์การสหประชาชาติ',
      '"เมื่อวานผมอาจทำผิดพลาด แต่วันนี้ผมก็ยังคงเป็นผม พร้อมกับรอยแผลและข้อบกพร่องทั้งหมดที่มี และพรุ่งนี้ผมอาจฉลาดขึ้นอีกสักนิด นั่นก็ยังคงเป็นตัวผม"'
    ],
    callouts: [
      {
        title: 'ICYMI: คำถามถึงตัวตนที่แท้จริงของทุกคน',
        body: '“คุณชื่ออะไร อะไรคือสิ่งที่ทำให้หัวใจของคุณเต้นแรง เล่าเรื่องราวของคุณให้โลกได้ยินหน่อยได้ไหมครับ”'
      }
    ]
  },
  {
    id: 'speech-white-house-2022',
    title: 'สุนทรพจน์ BTS ณ ทำเนียบขาว (White House Press Briefing 2022)',
    category: 'สุนทรพจน์ BTS',
    author: 'BTS · PRIZE FOR DICE Archive',
    date: 'May 31, 2022',
    readTime: '4 min read',
    image: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
    heroBgText: 'EQUALITY',
    leadHeading: 'ร่วมยืนหยัดต่อต้านอาชญากรรมจากความเกลียดชังต่อชาวเอเชียและสนับสนุนความหลากหลายทางวัฒนธรรม',
    inlineImage: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
    inlineCaption: 'Cr. Unkown',
    excerpt: 'ร่วมยืนหยัดต่อต้านอาชญากรรมจากความเกลียดชังต่อชาวเอเชียและสนับสนุนความหลากหลายทางวัฒนธรรม',
    body: [
      'BTS ได้รับเชิญสู่ทำเนียบขาวในเดือนแห่งมรดกชาวเอเชียอเมริกัน เพื่อร่วมส่งสารเรื่องความเคารพในความแตกต่างและพลังของดนตรีที่เชื่อมโยงผู้คนเข้าด้วยกัน',
      'สมาชิกทุกคนย้ำว่าความแตกต่างไม่ได้เป็นเรื่องผิด และความเคารพในความเป็นมนุษย์ของกันและกันคือจุดเริ่มต้นของการอยู่ร่วมกันอย่างสันติ'
    ],
    callouts: [
      {
        title: 'ICYMI: ดนตรีเป็นตัวเชื่อมที่ก้าวข้ามพรมแดนภาษา',
        body: '“การที่ทุกคนยอมรับว่าเราแตกต่างกัน และเปิดใจรับฟังกันและกัน คือจุดเริ่มต้นของความเท่าเทียมอย่างแท้จริง”'
      }
    ]
  }
];
