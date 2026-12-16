import type { ChartData, HouseNumber, RashiName, VedicPlanet } from "./calculations";
import { RASHIS } from "./calculations";

/**
 * Bhagya, 9th House & Ritual Deficit Engine
 * Source: Transcript #12 — Lunar Astro 9th House, Bhagya & 12-House 9th Lord Rules
 */

const SIGN_LORDS: Record<RashiName, VedicPlanet> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

export interface NinthLordHouseRule {
  house: HouseNumber;
  themeTitle: string;
  bhagyaTrigger: string;
  pitfallToAvoid: string;
  ritualRemedy: string;
  shastricStoryline: string;
  englishSummary: string;
}

export interface NinthHousePlanetRitual {
  planet: string;
  ritualTitle: string;
  deficitSign: string;
  ritualAction: string;
}

export interface EighthNinthLineageLink {
  hasExchange: boolean;
  hasLink: boolean;
  ninthLordInEighth: boolean;
  eighthLordInNinth: boolean;
  headline: string;
  ancestralGuidance: string;
  amavasyaPractice: string;
}

export interface BhagyaRitualAnalysis {
  ninthHouseSign: RashiName;
  ninthLord: VedicPlanet;
  ninthLordHouse: HouseNumber;
  eighthHouseSign: RashiName;
  eighthLord: VedicPlanet;
  eighthLordHouse: HouseNumber;
  planetsInNinth: NinthHousePlanetRitual[];
  eighthNinthLink: EighthNinthLineageLink;
  ninthLordRule: NinthLordHouseRule;
}

export const NINTH_LORD_HOUSE_RULES: Record<HouseNumber, NinthLordHouseRule> = {
  1: {
    house: 1,
    themeTitle: "स्व-अनुशासन, स्वास्थ्य व मार्गदर्शक विश्वास (1st House)",
    bhagyaTrigger: "नियमित स्वास्थ्य, शारीरिक-मानसिक अनुशासन और पिता/बॉस/गुरु के मार्गदर्शन पर विश्वास रखने से भाग्योदय होता है।",
    pitfallToAvoid: "लगातार पिता या बॉस में कमियाँ निकालना, परंपरा तोड़ना, या काम के दबाव में समय पर भोजन और स्वास्थ्य को अनदेखा करना।",
    ritualRemedy: "अपने दैनिक स्वास्थ्य व भोजन का समय तय रखें, आत्म-संशय (self-sabotage) छोड़ें और किसी अनुभवी मार्गदर्शक की सलाह को धैर्य से अपनाएँ।",
    shastricStoryline: "आपकी कुंडली में भाग्येश स्वयं लग्न (प्रथम भाव) में स्थित हैं, जिसका अर्थ है कि आपका भाग्य आपके अपने आचरण, स्वास्थ्य और अनुशासन से जुड़ा है। जब आप स्वयं को प्राथमिकता देते हैं और अपने पिता या वरिष्ठ मार्गदर्शक की बात पर भरोसा रखकर परंपरा का सम्मान करते हैं, तो कठिन परिस्थितियाँ भी स्वतः आपके पक्ष में मुड़ जाती हैं।",
    englishSummary: "9th Lord in 1st House: Fortune activates through self-care, disciplined meals/health, and trusting mentors or senior leadership.",
  },
  2: {
    house: 2,
    themeTitle: "परिवार के संस्कार व अन्नदान (2nd House)",
    bhagyaTrigger: "परिवार के मूल्यों, मर्यादाओं को सँभालने और घर आए व्यक्ति को भोजन कराने (अन्नदान) से भाग्य प्रबल होता है।",
    pitfallToAvoid: "परिवार की जिम्मेदारियों से दूर भागना, पारिवारिक नैतिकता में अस्थिरता लाना या घर में भोजन का अनादर करना।",
    ritualRemedy: "नियमित रूप से घर आए अतिथि या जरूरतमंद को सम्मानपूर्वक भोजन कराएँ (अन्न सेवा का संकल्प लें) और परिवार की मर्यादा सुरक्षित रखें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश द्वितीय भाव (कुटुंब और वाणी) से जुड़े हैं, इसलिए आपका भाग्योदय केवल अकेले प्रयास से नहीं बल्कि पूरे परिवार के सम्मान और अन्न-सेवा से जुड़ा है। घर में शुद्ध भोजन और अतिथि-सत्कार की परंपरा जितनी जीवंत रहेगी, आपका संचित भाग्य उतना ही स्थिर होकर फलेगा।",
    englishSummary: "9th Lord in 2nd House: Fortune grows by upholding family values and practicing regular food hospitality (Annadaan).",
  },
  3: {
    house: 3,
    themeTitle: "नए प्रयोग व विनम्र संवाद (3rd House)",
    bhagyaTrigger: "साहस के साथ नए मार्गों और आधुनिक पद्धतियों में प्रयोग करने, पर बड़ों की परंपरा का सम्मान बनाए रखने से भाग्य जागता है।",
    pitfallToAvoid: "नई सोच अपनाने के बाद पुरानी परंपरा या वरिष्ठ गुरुओं की आलोचना करना, उनका उपहास उड़ाना या निरर्थक बहस में उलझना।",
    ritualRemedy: "जब भी किसी बड़े या गुरु का उल्लेख हो तो विनम्रता रखें; बिना किसी को नीचा दिखाए अपने नए प्रयोगों और कौशल को शांत भाव से आगे बढ़ाएँ।",
    shastricStoryline: "आपकी कुंडली में भाग्येश तृतीय भाव (पराक्रम और नवाचार) में होने से आप पारंपरिक ढाँचों के बजाय नए और मौलिक तरीकों से आगे बढ़ते हैं। आपकी असली परीक्षा यही है कि नए प्रयोग करते समय भी आप पूर्वजों और गुरुओं की परंपरा का अपमान न करें—विनम्रता के साथ किया गया नवाचार ही आपका भाग्योदय कराएगा।",
    englishSummary: "9th Lord in 3rd House: Fortune blooms through courageous innovation while remaining humble and respectful toward elders and classics.",
  },
  4: {
    house: 4,
    themeTitle: "पृथ्वी सेवा, घर की शांति व विनम्रता (4th House)",
    bhagyaTrigger: "सुख-सुविधाओं (घर, वाहन, सम्मान) का भोग विनम्रता से करने और प्रकृति/समाज को वापस लौटाने से पुण्य बढ़ता है।",
    pitfallToAvoid: "सुख-भोग में अहंकारी हो जाना, पर्यावरण या जल को दूषित करना, या जन-संपर्क में विनम्रता खो देना।",
    ritualRemedy: "प्रातः धरती माता को नमन करें, वृक्ष लगाएँ, जल स्वच्छ रखने का प्रयास करें और अपने घर को शांत व स्वागतयोग्य बनाएँ।",
    shastricStoryline: "आपकी कुंडली में भाग्येश चतुर्थ भाव (सुख, भूमि और मातृभूमि) में स्थित होकर पूर्व पुण्यों का सुंदर भोग प्रदान करते हैं। लेकिन इस पुण्य को स्थायी रखने का गुप्त नियम यह है कि आप प्रकृति, धरती और समाज को निरंतर कुछ लौटाते रहें—पेड़ लगाना, जल बचाना और पब्लिक डीलिंग में विनम्र रहना आपके भाग्य को क्षीण होने से बचाएगा।",
    englishSummary: "9th Lord in 4th House: Protect and multiply good fortune through humility, peaceful hospitality at home, planting trees, and caring for earth/water.",
  },
  5: {
    house: 5,
    themeTitle: "छत्र-छाया व कनिष्ठों का संरक्षण (5th House)",
    bhagyaTrigger: "विद्यार्थियों, कनिष्ठों और असहाय लोगों को संरक्षण (छत्र-छाया) और सही दिशा देने से आपका भाग्य चमकता है।",
    pitfallToAvoid: "पद, ज्ञान या प्रसिद्धि मिलने पर केवल अपने तक सीमित रखना और नीचे काम करने वालों या युवाओं को सहारा न देना।",
    ritualRemedy: "जूनियर्स/विद्यार्थियों को मेंटर करें तथा धूप-बारिश में काम करने वाले श्रमिकों को छाता या तिरपाल (protection) भेंट करें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश पंचम भाव (बुद्धि, संतान और संरक्षण) में विराजमान हैं—अर्थात आपका भाग्य इस बात पर निर्भर है कि आप कितने लोगों के लिए 'छत्र-छाया' बन सकते हैं। जब आप अपने से छोटे या संघर्षशील लोगों को सुरक्षा और मार्गदर्शन देते हैं, तो जीवन में धोखे और बाधाएँ स्वतः दूर हो जाती हैं।",
    englishSummary: "9th Lord in 5th House: Fortune expands when you act as a protective umbrella (mentor juniors, shield workers, and guide students).",
  },
  6: {
    house: 6,
    themeTitle: "सेवा, नियम व निस्वार्थ सहायता (6th House)",
    bhagyaTrigger: "कठोर परिश्रम, स्पष्ट नियम-प्रोटोकॉल बनाने और रोगियों/संकटग्रस्त लोगों की सेवा करने से भाग्योदय होता है।",
    pitfallToAvoid: "बिना प्रक्रिया (SOP) के काम करना या कठिन समय में सेवा और कर्तव्य से जी चुराना।",
    ritualRemedy: "अस्पताल, कानूनी सहायता या किसी पीड़ित की समस्या सुलझाने में व्यावहारिक सेवा (Seva) दें और अपने कार्य में अनुशासित SOP बनाएँ।",
    shastricStoryline: "आपकी कुंडली में भाग्येश षष्ठ भाव (सेवा और संघर्ष) में होने से आपका भाग्य 'सेवा और अनुशासन' से खुलता है। जहाँ दूसरे लोग परेशानियों से पीछे हटते हैं, वहाँ जब आप ठोस नियमों और निस्वार्थ सेवा-भाव से किसी के रोग, विवाद या संकट को सुलझाते हैं, तो वही सेवा आपके लिए सबसे बड़ा राजयोग बन जाती है।",
    englishSummary: "9th Lord in 6th House: Fortune rises through dedicated service (Seva), structured SOPs, and helping others through health or legal hurdles.",
  },
  7: {
    house: 7,
    themeTitle: "गठबंधन धर्म व साझेदारी की निष्ठा (7th House)",
    bhagyaTrigger: "जीवनसाथी और व्यापारिक साझेदारों के प्रति पूर्ण ईमानदारी व उनकी उन्नति में सहयोग करने से आपकी प्रतिष्ठा और भाग्य दोगुना होता है।",
    pitfallToAvoid: "विवाह या साझेदारी में धोखा देना, पार्टनर के विरुद्ध जाना या केवल स्वार्थ के लिए समझौते तोड़ना।",
    ritualRemedy: "अपने जीवनसाथी व बिजनेस पार्टनर्स की उन्नति को प्राथमिकता दें—सत्यनिष्ठा से निभाया गया गठबंधन ही आपकी सबसे बड़ी साख (PR) बनेगा।",
    shastricStoryline: "आपकी कुंडली में भाग्येश सप्तम भाव (विवाह और साझेदारी) में स्थित हैं, इसलिए आपके जीवनसाथी और साझेदारों के प्रति आपका धर्म ही आपके भाग्य का सीधा पैमाना है। जब आप अपने पार्टनर की सफलता के लिए सच्चे मन से काम करते हैं, तो आपकी सामाजिक प्रतिष्ठा बिना किसी दिखावे के स्वतः निखर उठती है।",
    englishSummary: "9th Lord in 7th House: Fortune is directly tied to integrity in marriage and partnerships; uplifting partners multiplies your public goodwill.",
  },
  8: {
    house: 8,
    themeTitle: "पूर्वज ऋण, अमावस्या स्मरण व विरासत (8th House)",
    bhagyaTrigger: "अपने पूर्वजों, गुरुओं व पेशे के अग्रजों को सम्मान देने से उनका अटका हुआ पुण्य, मान-सम्मान और धन आपके माध्यम से प्राप्त होता है।",
    pitfallToAvoid: "प्रारंभिक सफलता मिलने पर अपने गुरुओं, पिता या पूर्वजों के सिद्धांतों और योगदान को भूल जाना।",
    ritualRemedy: "हर अमावस्या पर अपने पूर्वजों और अपने क्षेत्र के दिवंगत गुरुओं/अग्रजों का कृतज्ञता से स्मरण व तर्पण करें तथा उनके सिद्धांत जीवित रखें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश अष्टम भाव (रूपांतरण और गुप्त विरासत) में स्थित हैं—भावार्थ रत्नाकर के गहन सूत्र के अनुसार, आपके कुल या कार्यक्षेत्र में जिन पूर्वजों व गुरुओं को उनके कर्मों का पूरा सम्मान या प्रतिफल नहीं मिला, वह अब आपके माध्यम से पूर्ण होगा। बस हर अमावस्या पर पूर्वजों का स्मरण और उनके आदर्शों की रक्षा करना न भूलें।",
    englishSummary: "9th Lord in 8th House: Unclaimed lineage/mentor rewards flow through you; honor ancestors and pioneers every Amavasya and uphold their principles.",
  },
  9: {
    house: 9,
    themeTitle: "शास्त्रीय मर्यादा व अखंड आस्था (9th House)",
    bhagyaTrigger: "'बाय द बुक' चलने, पारंपरिक विधियों का पालन करने और गुरु-परंपरा पर अडिग विश्वास रखने से भाग्य सर्वोच्च फल देता है।",
    pitfallToAvoid: "हर आध्यात्मिक या पारंपरिक नियम में अत्यधिक तर्क-वितर्क (over-logic) घुसाकर उसकी मूल मर्यादा को छोटा करना।",
    ritualRemedy: "पारिवारिक व शास्त्रीय अनुष्ठानों को शॉर्टकट की बजाय विधिवत रूप से संपन्न करें और परंपरा का पूरा सम्मान बनाए रखें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश स्वयं नवम (भाग्य) भाव में विराजमान होकर अत्यंत शुभ स्थिति बनाते हैं। यहाँ सफलता का सीधा सूत्र 'मर्यादा और पूर्ण विश्वास' है—जहाँ परंपरा, गुरु-आज्ञा और शास्त्रोक्त विधि स्पष्ट हो, वहाँ अनावश्यक शॉर्टकट या कुतर्क न करें, क्योंकि आस्था ही आपके भाग्य की असली शक्ति है।",
    englishSummary: "9th Lord in 9th House: Best served by going 'by the book'—honoring traditional rituals, SOPs, and Guru guidance without over-rationalizing.",
  },
  10: {
    house: 10,
    themeTitle: "संस्था निर्माण व निष्पक्ष न्याय (10th House)",
    bhagyaTrigger: "धर्म और कर्म के मिलन (धर्म-कर्माधिपति योग) से आप नियम, मानक और संस्थाएँ स्थापित कर समाज को दिशा देते हैं।",
    pitfallToAvoid: "लोगों को खुश करने के चक्कर में नियमों से समझौता करना, या कार्यभार के बीच अपनी मानसिक शांति को पूरी तरह खो देना।",
    ritualRemedy: "कार्यक्षेत्र में सबके लिए समान व निष्पक्ष नियम लागू करें, पर साथ ही ऐसे भरोसेमंद सहयोगी रखें जो आपके मानसिक स्वास्थ्य की रक्षा करें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश दशम (कर्म) भाव में आकर धर्म-कर्माधिपति राजयोग का निर्माण करते हैं, जो आपको संस्थाएँ बनाने और नियम तय करने का उत्तरदायित्व देता है। निष्पक्ष निर्णय लेते समय कुछ लोग असहमत हो सकते हैं, इसलिए नियमों पर अडिग रहते हुए भी अपने मानसिक स्वास्थ्य और विश्वस्त सहयोगियों का घेरा बनाए रखें।",
    englishSummary: "9th Lord in 10th House: Dharma-Karmadhipati duty to build fair institutions and rules; stay principled while guarding mental health with trusted allies.",
  },
  11: {
    house: 11,
    themeTitle: "सामूहिक कल्याण व मित्र-धर्म (11th House)",
    bhagyaTrigger: "मित्रों, समूहों और व्यापक समाज के हित में अनूठे योगदान व बड़े दान-पुण्य करने से अपार भाग्योदय होता है।",
    pitfallToAvoid: "मित्रों या समूह का धन अटकाना, किसी योजना/स्कीम से लोगों को नुकसान पहुँचाना या सामूहिक विश्वास तोड़ना।",
    ritualRemedy: "अपने नेटवर्क और संसाधनों का उपयोग समाज के बड़े वर्ग को लाभ पहुँचाने में करें और हर आर्थिक लेन-देन में पूर्ण पारदर्शिता रखें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश एकादश भाव (लाभ और समाज) में होने से आपका भाग्य व्यक्तिगत स्वार्थ के बजाय सामूहिक कल्याण से जुड़ा है। जब आपके कार्यों से मित्रों और समाज के बड़े वर्ग को लाभ पहुँचता है, तो भाग्य अनपेक्षित ऊँचाइयों तक ले जाता है; पर किसी मित्र या समूह के धन के प्रति अन्याय भूलकर भी न करें।",
    englishSummary: "9th Lord in 11th House: Fortune multiplies through mass-benefit initiatives, transparent friend dealings, and impactful community charity.",
  },
  12: {
    house: 12,
    themeTitle: "विश्व-मानवता, आकाश ध्यान व तर्पण (12th House)",
    bhagyaTrigger: "जाति-धर्म की सीमाओं से ऊपर उठकर मानवता की सेवा, प्रकृति संरक्षण और जन्मस्थान से दूर कार्यों से भाग्योदय होता है।",
    pitfallToAvoid: "संकीर्ण भेदभाव में फँसना या केवल बाहरी दिखावे तक सीमित रहकर मूल मानवीय करुणा को भूल जाना।",
    ritualRemedy: "रात्रि में खुले आकाश के नीचे तारों को देखते हुए शांत संकल्प (manifestation) करें, तर्पण व जल-वृक्ष सेवा करें और मानवता की सेवा से जुड़ें।",
    shastricStoryline: "आपकी कुंडली में भाग्येश द्वादश भाव (विदेश, आकाश और मोक्ष) में स्थित हैं, जो आपके धर्म को किसी संकीर्ण दायरे से निकालकर समूची मानवता और प्रकृति से जोड़ते हैं। खुले आकाश के नीचे किया गया शांत संकल्प, पूर्वज तर्पण, अन्न-जल सेवा और जन्मस्थान से दूर किए गए कार्य आपके भाग्य के बंद द्वार तेजी से खोलते हैं।",
    englishSummary: "9th Lord in 12th House: Fortune unlocks away from birthplace and through universal humanity, nature care, tarpan, and open-sky evening reflection.",
  },
};

const NINTH_HOUSE_PLANET_RITUALS: Record<string, Omit<NinthHousePlanetRitual, "planet">> = {
  Mars: {
    ritualTitle: "मंगल नवम भाव — उत्सव व मिठाई वितरण रिचुअल (Celebration & Sweets Deficit)",
    deficitSign: "जन्म, जन्मदिन या शुभ अवसर पर मिठाई न बाँटने, भट्टी/भोज अधूरा छोड़ने अथवा भाइयों संग उत्सव टालने से मंगल से जुड़े संघर्ष या चोटें बढ़ सकती हैं।",
    ritualAction: "जन्मदिन, वर्षगाँठ या किसी भी शुभ कार्य पर मित्रों, बच्चों व आसपास के लोगों में मिठाई/भोजन बाँटकर मंगल के शुभत्व को सक्रिय करें।",
  },
  Sun: {
    ritualTitle: "सूर्य नवम भाव — नामकरण, पितृ सम्मान व सूर्योदय नियम",
    deficitSign: "जन्म/नामकरण या मुंडन के समय पिता, दादा या कुल-पुरोहित के सम्मान व आदित्य-पूजन की परंपरा अधूरी रही हो, या पिता/गुरु के प्रति कृतज्ञता व संवाद की कमी रही हो।",
    ritualAction: "नित्य प्रातः सूर्य को जल (अर्घ्य) दें, पिता व गुरु का आशीर्वाद लें और रविवार या जन्मदिन पर मंदिर में गेहूँ, गुड़ या ताँबे का पात्र दान करें।",
  },
  Moon: {
    ritualTitle: "चंद्र नवम भाव — अन्नप्राशन, जल व मातृ-आशीर्वाद सेवा",
    deficitSign: "बाल्यावस्था के अन्नप्राशन, जल-पूजन या माता/मातृ-तुल्य स्त्रियों के सम्मान व खीर/दूध के प्रसाद का रिचुअल अधूरा रह गया हो।",
    ritualAction: "सोमवार या पूर्णिमा को स्वच्छ जल, दूध, चावल या खीर का दान करें, माता का आशीर्वाद लें और जल-स्रोत के पास शांत ध्यान करें।",
  },
  Mercury: {
    ritualTitle: "बुध नवम भाव — विद्यारंभ, कन्या सम्मान व स्वाध्याय नियम",
    deficitSign: "विद्यारंभ/अक्षराभ्यासम संस्कार, गणेश-सरस्वती पूजन, या शुभ अवसरों पर बहन, बुआ, बेटी व कन्याओं को भेंट-मिठाई देने का रिचुअल छूट गया हो।",
    ritualAction: "बहन/बुआ/बेटी या कन्याओं को हरी वस्तु व मिठाई भेंट करें, किसी विद्यार्थी को पुस्तकें/कॉपी दान करें और सद्ग्रंथों का स्वाध्याय रखें।",
  },
  Jupiter: {
    ritualTitle: "गुरु नवम भाव — गुरु-दीक्षा, ब्राह्मण सम्मान व ज्ञान दान",
    deficitSign: "उपनयन/गुरु-दक्षिणा, बुजुर्गों व शिक्षकों को पीले वस्त्र/दक्षिणा देने या शुभ कार्य में पीपल/विष्णु पूजन की विधि अधूरी छूटी हो।",
    ritualAction: "गुरुवार को गुरु/शिक्षक का सम्मान कर पीले फल, चने की दाल या ज्ञान-सामग्री दान करें और नैतिक आचरण अडिग रखें।",
  },
  Venus: {
    ritualTitle: "शुक्र नवम भाव — कुलदेवी पूजन, सुहाग सम्मान व सात्विक उत्सव",
    deficitSign: "जन्म या विवाह के शुभ अवसर पर कुलदेवी पूजा, स्त्रियों/जीवनसाथी को वस्त्र-श्रृंगार भेंट या घर में सुगंधित दीप-उत्सव अधूरा रह गया हो।",
    ritualAction: "शुक्रवार को सुगंधित पुष्प, सफेद मिठाई, इत्र या वस्त्र का सम्मानपूर्वक दान करें और कुलदेवी/परिवार की स्त्रियों का आदर करें।",
  },
  Saturn: {
    ritualTitle: "शनि नवम भाव — श्रमजीवी सेवा, अन्न-तिल दान व धैर्य नियम",
    deficitSign: "शुभ कार्यों में घर के सेवकों, बुजुर्गों या मेहनतकश लोगों को भोजन-वस्त्र और हिस्से का सम्मान देना छूट गया हो।",
    ritualAction: "शनिवार को वरिष्ठ नागरिकों, श्रमिकों या दिव्यांगों को भोजन/चप्पल/तेल की विनम्र सहायता दें और नियमों का धैर्य से पालन करें।",
  },
  Rahu: {
    ritualTitle: "राहु नवम भाव — कुल-मर्यादा, अतिथि सत्कार व भ्रम-शुद्धि",
    deficitSign: "अचानक हुए परिवर्तनों या जन्मस्थान से दूर रहने के कारण कुल की परंपरा, बड़े-बुजुर्गों की सलाह या ससुराल/ननिहाल पक्ष का रिचुअल छूट गया हो।",
    ritualAction: "आधुनिक शोध व तकनीक को अपनाते हुए भी किसी एक प्रामाणिक गुरु-मार्ग का आदर रखें और पक्षियों/अतिथियों को दाना-जल दें।",
  },
  Ketu: {
    ritualTitle: "केतु नवम भाव — पितृ तर्पण, तीर्थ-संकल्प व श्वान सेवा",
    deficitSign: "पूर्वजों का श्राद्ध-तर्पण, कुल के किसी मन्नत/तीर्थ यात्रा का संकल्प या गणेश-आराधना अधूरी रह गई हो।",
    ritualAction: "नियमित मौन ध्यान करें, अधूरी तीर्थ-मन्नत या पितृ तर्पण पूर्ण करें और शांत भाव से कुत्तों/जीवों को भोजन खिलाएँ।",
  },
};

function clampHouse(h: number): HouseNumber {
  const normalized = ((Math.round(h) - 1) % 12 + 12) % 12 + 1;
  return normalized as HouseNumber;
}

/**
 * Analyzes 9th House Bhagya, 9th Lord placement (1–12), 9th-house planet rituals,
 * and 8th–9th ancestral lineage exchange from a ChartData object.
 */
export function analyzeBhagyaRituals(chart: ChartData): BhagyaRitualAnalysis {
  const lagnaIdx = ((Math.round(chart.lagnaNum ?? 0) % 12) + 12) % 12;
  const ninthIdx = (lagnaIdx + 8) % 12;
  const eighthIdx = (lagnaIdx + 7) % 12;

  const ninthHouseSign = RASHIS[ninthIdx];
  const eighthHouseSign = RASHIS[eighthIdx];

  const ninthLord = SIGN_LORDS[ninthHouseSign];
  const eighthLord = SIGN_LORDS[eighthHouseSign];

  const ninthLordHouse = clampHouse(chart.planets?.[ninthLord]?.house ?? 9);
  const eighthLordHouse = clampHouse(chart.planets?.[eighthLord]?.house ?? 8);

  const planetsInNinth: NinthHousePlanetRitual[] = Object.entries(chart.planets ?? {})
    .filter(([, p]) => p && Math.round(p.house) === 9)
    .map(([planet]) => {
      const spec = NINTH_HOUSE_PLANET_RITUALS[planet];
      if (!spec) {
        return {
          planet,
          ritualTitle: `${planet} नवम भाव — नैतिक व पारंपरिक अनुष्ठान`,
          deficitSign: "नवम भाव के ग्रह से जुड़े शुभ संस्कार या कर्तव्य अधूरे रहने पर बाधा आ सकती है।",
          ritualAction: "इस ग्रह से जुड़े शुभ दिन पर सकारात्मक दान, आभार और पारंपरिक संकल्प का पालन करें।",
        };
      }
      return { planet, ...spec };
    });

  const ninthLordInEighth = ninthLordHouse === 8;
  const eighthLordInNinth = eighthLordHouse === 9;
  const hasExchange = ninthLordInEighth && eighthLordInNinth;
  const hasLink = hasExchange || ninthLordInEighth || eighthLordInNinth;

  const eighthNinthLink: EighthNinthLineageLink = hasExchange
    ? {
        hasExchange: true,
        hasLink: true,
        ninthLordInEighth,
        eighthLordInNinth,
        headline: `8th–9th भाव परिवर्तन योग (${eighthLord} H9 ↔ ${ninthLord} H8)`,
        ancestralGuidance:
          "भावार्थ रत्नाकर के अनुसार अष्टम-नवम का यह संबंध दर्शाता है कि आपके कुल, पिता या कार्यक्षेत्र के जिन पूर्वजों व गुरुओं को उनके कर्मों का पूरा सम्मान या प्रतिफल नहीं मिला, वह रुकी हुई विरासत और आशीर्वाद अब आपके माध्यम से पूर्ण होगा।",
        amavasyaPractice:
          "हर अमावस्या पर अपने पूर्वजों और अपने प्रोफेशन/विद्या के दिवंगत गुरुओं का स्मरण कर उनके सिद्धांतों को जीवित रखें।",
      }
    : hasLink
      ? {
          hasExchange: false,
          hasLink: true,
          ninthLordInEighth,
          eighthLordInNinth,
          headline: ninthLordInEighth
            ? `नवमेश (${ninthLord}) अष्टम भाव में — पितृ व गुरु विरासत योग`
            : `अष्टमेश (${eighthLord}) नवम भाव में — रिचुअल पूर्णता संकेत`,
          ancestralGuidance: ninthLordInEighth
            ? "भाग्येश के अष्टम भाव में होने से आपकी उन्नति पूर्वजों, गुरुओं और पूर्व पीढ़ी के अधूरे कर्मों को सम्मानपूर्वक पूर्ण करने से जुड़ी है। सफलता मिलने पर कभी अपने मूल मार्गदर्शकों को न भूलें।"
            : "अष्टमेश के नवम भाव में होने से भाग्य को सक्रिय करने के लिए संबंधित ग्रह के पारंपरिक रिचुअल्स और पारिवारिक शुभ कार्यों को पूर्ण करना आवश्यक होता है।",
          amavasyaPractice:
            "हर अमावस्या पर कुल के पूर्वजों, पिता और विद्या-गुरुओं के प्रति कृतज्ञता व तर्पण का नियम रखें।",
        }
      : {
          hasExchange: false,
          hasLink: false,
          ninthLordInEighth: false,
          eighthLordInNinth: false,
          headline: "नवमेश–अष्टम सामान्य संबंध (नियमित पितृ कृतज्ञता)",
          ancestralGuidance:
            "आपकी कुंडली में 8th–9th का सीधा परिवर्तन नहीं है, फिर भी अमावस्या पर पूर्वजों और गुरुओं का स्मरण आपके नवम भाव के पुण्य को निरंतर पोषित करता है।",
          amavasyaPractice:
            "मासिक अमावस्या पर परिवार के बड़े-बुजुर्गों व गुरुजनों के प्रति कृतज्ञता और सात्विक दान बनाए रखें।",
        };

  return {
    ninthHouseSign,
    ninthLord,
    ninthLordHouse,
    eighthHouseSign,
    eighthLord,
    eighthLordHouse,
    planetsInNinth,
    eighthNinthLink,
    ninthLordRule: NINTH_LORD_HOUSE_RULES[ninthLordHouse],
  };
}
