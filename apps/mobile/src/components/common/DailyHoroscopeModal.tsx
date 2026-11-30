import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

const { width } = Dimensions.get('window');

interface DailyHoroscopeModalProps {
  visible: boolean;
  onClose: () => void;
  onBookPuja?: (pujaTitle: string) => void;
}

interface AspectScores {
  love: number;
  career: number;
  finance: number;
  health: number;
}

interface PanchangInfo {
  tithi: string;
  nakshatra: string;
  shubhChoghadiya: string;
  rahuKaal: string;
}

interface RashiData {
  id: string;
  name: string;
  marathiName: string;
  symbol: string;
  lord: string;
  element: string;
  luckScore: number;
  luckLabel: string;
  aspectScores: AspectScores;
  panchang: PanchangInfo;
  dos: string[];
  donts: string[];
  affirmation: string;
  general: string;
  career: string;
  finance: string;
  family: string;
  health: string;
  luckyColor: string;
  luckyNumber: string;
  shubhMuhurat: string;
  remedyMantra: string;
  recommendedPuja: string;
}

const RASHIS: RashiData[] = [
  {
    id: 'mesh',
    name: 'Mesh (Aries)',
    marathiName: 'मेष',
    symbol: '♈',
    lord: 'Mangal (Mars)',
    element: 'Agni (Fire)',
    luckScore: 94,
    luckLabel: 'महाभाग्यशाली योग (Outstanding Luck)',
    aspectScores: { love: 88, career: 96, finance: 92, health: 85 },
    panchang: {
      tithi: 'मार्गशीर्ष कृष्ण एकादशी',
      nakshatra: 'अश्विनी / भरणी',
      shubhChoghadiya: 'अमृत (09:00 AM - 10:30 AM)',
      rahuKaal: 'दुपारी 01:30 ते 03:00 (अशुभ काळ टाळा)',
    },
    dos: [
      'महत्त्वाच्या कामासाठी निघताना लाल किंवा केशरी वस्त्र परिधान करा',
      'सकाळी हनुमानाचे दर्शन घेऊन शेंदूर टिळा लावा',
      'वरिष्ठांशी सुसंवाद साधून नवीन प्रकल्पाची सुरुवात करा',
    ],
    donts: [
      'घाईगडबडीत कोणावरही रागावू नका व संयम बाळगा',
      'दुपारी राहु काळात मोठे आर्थिक व्यवहार करणे टाळा',
      'विनाकारण वादविवादात पडू नका',
    ],
    affirmation: 'माझ्यामध्ये अफाट ऊर्जा आणि नेतृत्वशक्ती आहे. आज प्रत्येक कार्यात मला ईश्वरीय विजय प्राप्त होत आहे.',
    general: 'आजचा दिवस नवीन संधींचा आणि आत्मविश्वासाचा आहे. चंद्र गोचर तुमच्या अनुकूल असल्याने महत्त्वपूर्ण कामांमध्ये गती येईल. जुने वाद संपुष्टात येतील.',
    career: 'कामाच्या ठिकाणी तुमच्या नेतृत्वाची प्रशंसा होईल. वरिष्ठांचे सहकार्य लाभेल आणि नवीन जबाबदारी मिळण्याचे संकेत आहेत.',
    finance: 'आर्थिक स्थिती बळकट राहील. व्यवसायात चांगला नफा अपेक्षित आहे. नवीन गुंतवणुकीसाठी दुपारचा काळ लाभदायक राहील.',
    family: 'कुटुंबात आनंदाचे आणि उत्साहाचे वातावरण राहील. जोडीदारासोबत धार्मिक कार्यामध्ये वेळ व्यतीत कराल.',
    health: 'उत्साह उत्तम राहील, परंतु जास्त धावपळीमुळे संध्याकाळी थकवा जाणवू शकतो. पाणी भरपूर प्या.',
    luckyColor: 'केशरी व लाल (Saffron & Red)',
    luckyNumber: '9 आणि 1',
    shubhMuhurat: 'सकाळी 09:15 ते 11:30',
    remedyMantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    recommendedPuja: 'Ganesh Puja',
  },
  {
    id: 'vrishabh',
    name: 'Vrishabh (Taurus)',
    marathiName: 'वृषभ',
    symbol: '♉',
    lord: 'Shukra (Venus)',
    element: 'Prithvi (Earth)',
    luckScore: 91,
    luckLabel: 'सुख-समृद्धी योग (Prosperous Day)',
    aspectScores: { love: 95, career: 88, finance: 93, health: 86 },
    panchang: {
      tithi: 'मार्गशीर्ष कृष्ण द्वादशी',
      nakshatra: 'रोहिणी नक्षत्र',
      shubhChoghadiya: 'शुभ व लाभ (11:00 AM - 01:30 PM)',
      rahuKaal: 'दुपारी 03:00 ते 04:30',
    },
    dos: [
      'घरगुती सुखसोयी व कौटुंबिक संवादाला प्राधान्य द्या',
      'लक्ष्मी देवीला पांढरे फुल व खडीसाखर अर्पण करा',
      'कला किंवा सर्जनशील कामात वेळ व्यतीत करा',
    ],
    donts: [
      'अहंकार किंवा हट्टीपणा दाखवणे टाळा',
      'अनोळखी व्यक्तीला पैसे उसने देणे टाळा',
      'अति थंड पदार्थांचे सेवन करू नका',
    ],
    affirmation: 'माझे जीवन समृद्धी, सौंदर्य आणि समाधानाने परिपूर्ण आहे. सर्व नात्यांमध्ये प्रेम नांदत आहे.',
    general: 'आज सुखसोयींमध्ये वाढ होईल आणि कला किंवा सौन्दर्य क्षेत्राशी निगडीत कामात यश लाभेल. मित्रांची अनपेक्षित मदत मिळेल.',
    career: 'सहकाऱ्यांशी वाद घालणे टाळा. कामावर लक्ष केंद्रित केल्यास रखडलेले प्रकल्प आज पूर्णत्वास जातील.',
    finance: 'आर्थिक प्राप्तीचे नवे मार्ग निर्माण होतील. घराच्या सजावटीवर किंवा कौटुंबिक खरेदीवर खर्च होऊ शकतो.',
    family: 'घरगुती जीवन सुखद आणि शांतीपूर्ण राहील. मुलांच्या प्रगतीमुळे मन प्रसन्न राहील.',
    health: 'घसा किंवा कफ विकारांची काळजी घ्या. थंड पेये टाळा आणि सात्विक आहार घ्या.',
    luckyColor: 'पांढरा व गुलाबी (White & Rose)',
    luckyNumber: '6 आणि 5',
    shubhMuhurat: 'दुपारी 12:45 ते 02:30',
    remedyMantra: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    recommendedPuja: 'Lakshmi Puja',
  },
  {
    id: 'mithun',
    name: 'Mithun (Gemini)',
    marathiName: 'मिथुन',
    symbol: '♊',
    lord: 'Budha (Mercury)',
    element: 'Vayu (Air)',
    luckScore: 89,
    luckLabel: 'बुद्धी व यश वृद्धी (Intellectual Triumph)',
    aspectScores: { love: 84, career: 94, finance: 89, health: 90 },
    panchang: {
      tithi: 'कृष्ण त्रयोदशी',
      nakshatra: 'मृगशीर्ष नक्षत्र',
      shubhChoghadiya: 'चर व लाभ (02:00 PM - 04:30 PM)',
      rahuKaal: 'सकाळी 10:30 ते 12:00',
    },
    dos: [
      'महत्त्वाच्या बैठकीत आत्मविश्वासाने मत मांडा',
      'हिरवे वस्त्र किंवा रुमाल सोबत बाळगा',
      'गाईला हिरवा चारा किंवा गूळ-पोळी खाऊ घाला',
    ],
    donts: [
      'द्विधा मनस्थितीत कोणताही महत्त्वाचा करार करू नका',
      'कामाच्या ठिकाणी गुप्त चर्चा करणे टाळा',
      'रात्री उशिरापर्यंत जागरण टाळा',
    ],
    affirmation: 'माझी विचारसरणी स्पष्ट आणि प्रभावी आहे. माझे संभाषण इतरांना प्रेरित करते आणि यश खेचून आणते.',
    general: 'संभाषण आणि बौद्धिक चर्चेत तुमचे वर्चस्व राहील. प्रवासाचे उत्तम योग असून महत्त्वाचे व्यावसायिक संपर्क स्थापित होतील.',
    career: 'मार्केटिंग, लेखन, आयटी किंवा शिक्षणाशी निगडित व्यक्तींसाठी आजचा दिवस अतिशय फायदेशीर ठरेल.',
    finance: 'व्यवहारात सतर्कता बाळगा. शेअर्स किंवा अल्पकालीन गुंतवणुकीतून अचानक लाभ होण्याची शक्यता आहे.',
    family: 'भावंडांशी नाते अधिक घट्ट होईल. घरात काही शुभ किंवा धार्मिक चर्चेची सुरुवात होईल.',
    health: 'मानसिक ताण कमी होईल. प्राणायाम आणि हलका व्यायाम तुम्हाला दिवसभर ताजेतवाने ठेवेल.',
    luckyColor: 'हिरवा व पिवळा (Emerald Green)',
    luckyNumber: '5 आणि 3',
    shubhMuhurat: 'दुपारी 03:00 ते 04:45',
    remedyMantra: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    recommendedPuja: 'Satyanarayan Katha',
  },
  {
    id: 'karka',
    name: 'Karka (Cancer)',
    marathiName: 'कर्क',
    symbol: '♋',
    lord: 'Chandra (Moon)',
    element: 'Jal (Water)',
    luckScore: 87,
    luckLabel: 'शांती व कौटुंबिक सौख्य (Peaceful & Auspicious)',
    aspectScores: { love: 94, career: 82, finance: 86, health: 88 },
    panchang: {
      tithi: 'कृष्ण चतुर्दशी',
      nakshatra: 'पुनर्वसु / पुष्य',
      shubhChoghadiya: 'अमृत (08:00 AM - 09:30 AM)',
      rahuKaal: 'सकाळी 07:30 ते 09:00',
    },
    dos: [
      'आईचे किंवा ज्येष्ठांचे आशीर्वाद घेऊन कामाची सुरुवात करा',
      'शिवपिंडीवर पांढरे फुल व कच्चे दूध अर्पण करा',
      'पाणी भरपूर प्या आणि मन शांत ठेवा',
    ],
    donts: [
      'अतिसंवेदनशील होऊन निर्णय घेणे टाळा',
      'भूतकाळातील वाईट आठवणींवर विचार करू नका',
      'मसालेदार व जड अन्न टाळा',
    ],
    affirmation: 'माझे मन शांत आणि स्थिर आहे. मी जीवनातील प्रत्येक क्षणाचा सकारात्मक स्वीकार करतो.',
    general: 'भावनांवर नियंत्रण ठेवा आणि व्यावहारिक दृष्टिकोन स्वीकारा. माता आणि मातृपक्षाचे विशेष आशीर्वाद लाभतील.',
    career: 'कार्यक्षेत्रात एकाग्रता वाढेल. नवीन संकल्पना राबवण्यासाठी दिवस अनुकूल आहे.',
    finance: 'स्थिर संपत्ती किंवा वाहनाशी संबंधित व्यवहार फलद्रूप ठरतील. विनाकारण उधारी देणे टाळा.',
    family: 'कौटुंबिक सौख्य उत्तम लाभेल. प्रिय व्यक्तींसोबत संध्याकाळ आनंदात व्यतीत होईल.',
    health: 'पचनसंस्थेची काळजी घ्या. रात्री वेळेवर विश्रांती घेणे आवश्यक आहे.',
    luckyColor: 'मोती पांढरा व रुपेरी (Pearl White)',
    luckyNumber: '2 आणि 7',
    shubhMuhurat: 'सकाळी 07:30 ते 09:00',
    remedyMantra: 'ॐ श्रां श्रीं श्रौं सः चंद्राय नमः',
    recommendedPuja: 'Rudrabhishek',
  },
  {
    id: 'simha',
    name: 'Simha (Leo)',
    marathiName: 'सिंह',
    symbol: '♌',
    lord: 'Surya (Sun)',
    element: 'Agni (Fire)',
    luckScore: 97,
    luckLabel: 'सूर्य तेज व राज्य सन्मान (Supreme Royal Fortune)',
    aspectScores: { love: 90, career: 98, finance: 95, health: 93 },
    panchang: {
      tithi: 'अमावस्या / प्रतिपदा',
      nakshatra: 'मघा नक्षत्र',
      shubhChoghadiya: 'शुभ (10:00 AM - 11:30 AM)',
      rahuKaal: 'दुपारी 04:30 ते 06:00',
    },
    dos: [
      'सकाळी तांब्याच्या पात्राने सूर्याला कुंकुमयुक्त अर्घ्य द्या',
      'सरकारी किंवा अधिकृत कामांना आजच गती द्या',
      'वडिलांचा सल्ला घ्या व त्यांचा आदर करा',
    ],
    donts: [
      'कामाच्या ठिकाणी कोणाशीही वाद किंवा उद्धटपणा करू नका',
      'अति आत्मविश्वासात कागदपत्रे न वाचता स्वाक्षरी करू नका',
      'उन्हात जास्त फिरणे टाळा',
    ],
    affirmation: 'माझ्यात सूर्यासारखे तेज आणि प्रभाव आहे. मी यशाच्या शिखराकडे अविरत वाटचाल करत आहे.',
    general: 'सूर्याच्या तेजाने तुमची प्रतिष्ठा व प्रभाव वाढेल. सरकारी किंवा प्रशासकीय कामात मोठी अनुकूलता मिळेल.',
    career: 'प्रकल्प प्रमुख म्हणून जबाबदारी सांभाळाल. सहकाऱ्यांचे पूर्ण सहकार्य लाभेल आणि पदोन्नतीचे संकेत मिळतील.',
    finance: 'आर्थिक उत्पन्नामध्ये चांगली वाढ होईल. जुनी वसुली आज अनपेक्षितरीत्या हाती येईल.',
    family: 'वडिलांचा सल्ला मोलाचा ठरेल. कुटुंबातील शुभकार्याची तयारी वेगाने पुढे जाईल.',
    health: 'ऊर्जा आणि चैतन्य उच्च पातळीवर राहील. डोळ्यांचे आरोग्य आणि रक्तदाब संतुलित ठेवा.',
    luckyColor: 'सोनेरी व तांबडा (Royal Gold & Orange)',
    luckyNumber: '1 आणि 9',
    shubhMuhurat: 'सकाळी 10:00 ते 11:45',
    remedyMantra: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    recommendedPuja: 'Navgraha Shanti',
  },
  {
    id: 'kanya',
    name: 'Kanya (Virgo)',
    marathiName: 'कन्या',
    symbol: '♍',
    lord: 'Budha (Mercury)',
    element: 'Prithvi (Earth)',
    luckScore: 90,
    luckLabel: 'कार्यसिद्धी व लाभ योग (Success & Precision)',
    aspectScores: { love: 86, career: 95, finance: 91, health: 87 },
    panchang: {
      tithi: 'शुक्ल द्वितीया',
      nakshatra: 'उत्तरा फाल्गुनी / हस्त',
      shubhChoghadiya: 'लाभ (01:30 PM - 03:00 PM)',
      rahuKaal: 'दुपारी 12:00 ते 01:30',
    },
    dos: [
      'हिशोब आणि आर्थिक व्यवहारात स्पष्टता ठेवा',
      'गणपती बाप्पाला २१ दुर्वा अर्पण करा',
      'नियोजनबद्ध कामाची यादी बनवून पूर्ण करा',
    ],
    donts: [
      'लहान-सहान चुकांवरून स्वतःला त्रास करून घेऊ नका',
      'कोणालाही विनाकारण जामीन राहू नका',
      'अति विचार करून कामात विलंब करू नका',
    ],
    affirmation: 'माझे नियोजन अचूक आहे. माझे कौशल्य आणि कष्ट मला उत्कृष्ट फळ मिळवून देत आहेत.',
    general: 'तपशिलांवर लक्ष केंद्रित करा. नियोजनबद्ध काम केल्यास मोठी कामे सहज मार्गी लागतील.',
    career: 'हिशोब, विश्लेषण आणि संपादन कार्यात मोठे यश. परदेशी किंवा बाह्य स्त्रोतांशी संवाद साधाल.',
    finance: 'बचतीमध्ये वाढ होईल. अनावश्यक खर्चावर नियंत्रण ठेवणे सहज शक्य होईल.',
    family: 'घरगुती जबाबदाऱ्या वेळेवर पार पाडाल. नातेवाईकांचे घरी आगमन होऊ शकते.',
    health: 'त्वचेची काळजी घ्या आणि पुरेसे पाणी प्या. ध्यानधारणेने मानसिक शांतता लाभेल.',
    luckyColor: 'पोपटी व हलका निळा (Light Green)',
    luckyNumber: '5 आणि 8',
    shubhMuhurat: 'दुपारी 01:30 ते 03:15',
    remedyMantra: 'ॐ बुं बुधाय नमः',
    recommendedPuja: 'Ganesh Puja',
  },
  {
    id: 'tula',
    name: 'Tula (Libra)',
    marathiName: 'तूळ',
    symbol: '♎',
    lord: 'Shukra (Venus)',
    element: 'Vayu (Air)',
    luckScore: 92,
    luckLabel: 'सामंजस्य व समृद्धी (Harmony & Balance)',
    aspectScores: { love: 96, career: 89, finance: 90, health: 89 },
    panchang: {
      tithi: 'शुक्ल तृतीया',
      nakshatra: 'चित्रा / स्वाती',
      shubhChoghadiya: 'अमृत (02:00 PM - 03:30 PM)',
      rahuKaal: 'दुपारी 01:30 ते 03:00',
    },
    dos: [
      'जोडीदाराशी आणि सहकाऱ्यांशी गोड संवाद ठेवा',
      'सुवासिक अत्तर किंवा चंदन लावा',
      'भागीदारी व्यवसायातील करार तपासा',
    ],
    donts: [
      'मोहाच्या आहारी जाऊन उधळपट्टी करू नका',
      'निर्णय घेण्यात जास्त संकोच करू नका',
      'कंबर किंवा पाठदुखीकडे दुर्लक्ष करू नका',
    ],
    affirmation: 'मी शांत, संतुलित आणि न्यायप्रिय आहे. माझे जीवन सौख्य आणि संपत्तीने भरून गेले आहे.',
    general: 'संतुलन आणि सामंजस्याने दिवस सुखद जाईल. भागीदारी व्यवसायात लाभदायक चर्चा होईल.',
    career: 'सहकाऱ्यांशी सुसंवाद साधून कामात यश संपादन कराल. नवीन करारांवर स्वाक्षरी होऊ शकते.',
    finance: 'उत्पन्न आणि खर्चात उत्तम ताळमेळ राहील. चैनीच्या वस्तूंवर संयमाने खर्च करा.',
    family: 'दांपत्य जीवनात गोडवा वाढेल. जोडीदाराशी असलेले मतभेद संपुष्टात येतील.',
    health: 'कंबरेचे व पाठीचे दुखणे टाळण्यासाठी योग्य स्थितीत बसा. हलके योगासने करा.',
    luckyColor: 'फिकट निळा व चंदेरी (Sky Blue)',
    luckyNumber: '6 आणि 2',
    shubhMuhurat: 'दुपारी 02:00 ते 03:45',
    remedyMantra: 'ॐ शुं शुक्राय नमः',
    recommendedPuja: 'Lakshmi Puja',
  },
  {
    id: 'vrishchik',
    name: 'Vrishchik (Scorpio)',
    marathiName: 'वृश्चिक',
    symbol: '♏',
    lord: 'Mangal (Mars)',
    element: 'Jal (Water)',
    luckScore: 88,
    luckLabel: 'विजय व आत्मबळ (Strength & Victory)',
    aspectScores: { love: 83, career: 93, finance: 89, health: 88 },
    panchang: {
      tithi: 'शुक्ल चतुर्थी',
      nakshatra: 'विशाखा / अनुराधा',
      shubhChoghadiya: 'शुभ (08:30 AM - 10:00 AM)',
      rahuKaal: 'दुपारी 01:30 ते 03:00',
    },
    dos: [
      'हनुमान चालीसाचे श्रद्धेने पठण करा',
      'गुंतागुंतीच्या कामांमध्ये धैर्याने पुढाकार घ्या',
      'लाल चंदन किंवा कुंकू टिळा लावा',
    ],
    donts: [
      'कोणाचाही मत्सर किंवा सूडबुद्धी ठेवू नका',
      'मसालेदार अन्न जास्त खाऊ नका',
      'गुप्त गोष्टी उघड करू नका',
    ],
    affirmation: 'माझ्यात सर्व संकटांवर मात करण्याचे सामर्थ्य आहे. माझा विजय अटळ आहे.',
    general: 'आत्मबळ आणि धाडसाने कठीण कामे पूर्ण कराल. गूढ शास्त्रे किंवा संशोधनात्मक कामात विशेष रुची निर्माण होईल.',
    career: 'गुप्त शत्रूंवर मात कराल. तुमचे प्रयत्न योग्य दिशेने चालू राहतील आणि यश संपादन होईल.',
    finance: 'अचानक धनलाभ किंवा जुने कर्ज फिटण्याचे योग आहेत. गुंतवणूक करताना खबरदारी घ्या.',
    family: 'घरातील ज्येष्ठांशी मनमोकळा संवाद साधा. मित्रांसोबत काही मतभेद असल्यास ते दूर होतील.',
    health: 'पोटाचे विकार टाळण्यासाठी मसालेदार अन्न टाळा. नियमित व्यायाम ठेवा.',
    luckyColor: 'गडद लाल व मरून (Maroon & Crimson)',
    luckyNumber: '9 आणि 4',
    shubhMuhurat: 'सकाळी 08:30 ते 10:15',
    remedyMantra: 'ॐ अं अंगारकाय नमः',
    recommendedPuja: 'Hanuman Puja',
  },
  {
    id: 'dhanu',
    name: 'Dhanu (Sagittarius)',
    marathiName: 'धनु',
    symbol: '♐',
    lord: 'Guru (Jupiter)',
    element: 'Agni (Fire)',
    luckScore: 96,
    luckLabel: 'गुरू कृपा व भाग्योदय (Divine Grace & Fortune)',
    aspectScores: { love: 92, career: 97, finance: 95, health: 91 },
    panchang: {
      tithi: 'शुक्ल पंचमी',
      nakshatra: 'ज्येष्ठा / मूळ',
      shubhChoghadiya: 'अमृत व लाभ (11:00 AM - 01:00 PM)',
      rahuKaal: 'दुपारी 01:30 ते 03:00',
    },
    dos: [
      'पिवळे वस्त्र किंवा हळदीचा टिळा लावा',
      'गुरूजन, शिक्षक व कुलदैवतांचे स्मरण करा',
      'धार्मिक किंवा ज्ञानवर्धक कामात सहभागी व्हा',
    ],
    donts: [
      'अति आशावादी होऊन विनाकारण खर्च करू नका',
      'ज्येष्ठांच्या सल्ल्याचा अनादर करू नका',
      'घमेंडीपणा टाळा',
    ],
    affirmation: 'ईश्वराची कृपा सदैव माझ्यासोबत आहे. ज्ञानाचा प्रकाश मला नेहमी योग्य दिशा दाखवतो.',
    general: 'गुरूच्या कृपेने भाग्य आज तुमच्या सोबत आहे. आध्यात्मिक प्रगती आणि देवदर्शनाचे शुभ योग येतील.',
    career: 'उच्च शिक्षणात किंवा मार्गदर्शक भूमिकेत मोठा आदर मिळेल. नोकरीत अनुकूल बदलाचे संकेत आहेत.',
    finance: 'आर्थिक स्थैर्य लाभेल. धर्मदाय कार्यासाठी किंवा तीर्थयात्रेसाठी शुभ खर्च कराल.',
    family: 'मुलांकडून अभिमानास्पद बातमी समजेल. कुटुंबात समाधानाचे वातावरण राहील.',
    health: 'आरोग्य उत्तम राहील. सकाळच्या कोवळ्या उन्हात फेरफटका मारणे लाभदायक ठरेल.',
    luckyColor: 'पिवळा व हळदी रंग (Saffron Yellow)',
    luckyNumber: '3 आणि 12',
    shubhMuhurat: 'सकाळी 11:00 ते दुपारी 12:45',
    remedyMantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    recommendedPuja: 'Satyanarayan Katha',
  },
  {
    id: 'makar',
    name: 'Makar (Capricorn)',
    marathiName: 'मकर',
    symbol: '♑',
    lord: 'Shani (Saturn)',
    element: 'Prithvi (Earth)',
    luckScore: 86,
    luckLabel: 'कर्मयोग व दृढनिश्चय (Disciplined Achievement)',
    aspectScores: { love: 82, career: 93, finance: 89, health: 84 },
    panchang: {
      tithi: 'शुक्ल षष्ठी',
      nakshatra: 'पूर्वाषाढा / उत्तराषाढा',
      shubhChoghadiya: 'शुभ (04:00 PM - 05:30 PM)',
      rahuKaal: 'दुपारी 12:00 ते 01:30',
    },
    dos: [
      'गरजू व्यक्तीला किंवा सेवेकऱ्यांना अन्नदान/मदत करा',
      'शनी मंदिरात जाऊन तिळाच्या तेलाचा दिवा लावा',
      'कठोर परिश्रमात सातत्य ठेवा',
    ],
    donts: [
      'आळस किंवा काम पुढे ढकलण्याची सवय टाळा',
      'कुटुंबीयांवर विनाकारण संशय घेऊ नका',
      'सांधेदुखी असल्यास जड वजन उचलणे टाळा',
    ],
    affirmation: 'माझे कष्ट आणि प्रामाणिकपणा मला चिरंतन यश मिळवून देत आहेत. मी धैर्यवान आहे.',
    general: 'कठोर परिश्रम आणि शिस्तीचे आज चीज होईल. धैर्य आणि संयम तुमच्या यशाची मुख्य गुरुकिल्ली ठरेल.',
    career: 'जटिल व्यावसायिक समस्यांवर यशस्वी तोडगा काढाल. कामाच्या ठिकाणी तुमचे स्थान बळकट होईल.',
    finance: 'दीर्घकालीन गुंतवणुकीतून लाभ मिळण्याची शक्यता. काटकसरीने केलेली बचत फलद्रूप ठरेल.',
    family: 'ज्येष्ठ सदस्यांचे आरोग्य सुधारेल. कौटुंबिक जबाबदाऱ्या यशस्वीपणे पार पाडाल.',
    health: 'सांधेदुखी किंवा गुडघ्यांची काळजी घ्या. नियमित तीळ तेलाचे मालिश करा.',
    luckyColor: 'गडद निळा व काळा (Navy Blue)',
    luckyNumber: '8 आणि 10',
    shubhMuhurat: 'दुपारी 04:00 ते 05:30',
    remedyMantra: 'ॐ शं शनैश्चराय नमः',
    recommendedPuja: 'Shani Shanti Puja',
  },
  {
    id: 'kumbh',
    name: 'Kumbh (Aquarius)',
    marathiName: 'कुंभ',
    symbol: '♒',
    lord: 'Shani (Saturn)',
    element: 'Vayu (Air)',
    luckScore: 90,
    luckLabel: 'नवनिर्मिती व लोकसंग्रह (Innovation & Social Respect)',
    aspectScores: { love: 87, career: 94, finance: 91, health: 89 },
    panchang: {
      tithi: 'शुक्ल सप्तमी',
      nakshatra: 'श्रवण / धनिष्ठा',
      shubhChoghadiya: 'लाभ (01:15 PM - 02:45 PM)',
      rahuKaal: 'सकाळी 10:30 ते 12:00',
    },
    dos: [
      'मित्रमंडळींशी चर्चा करून सामाजिक किंवा तांत्रिक उपक्रम राबवा',
      'पक्षांना धान्य आणि पिण्याचे पाणी ठेवा',
      'नवीन कल्पना प्रत्यक्षात आणण्यासाठी प्रयत्न करा',
    ],
    donts: [
      'एकाकीपणा किंवा निराशावादी विचार करू नका',
      'भावनिक होऊन आर्थिक जोखीम पत्करू नका',
      'पायांच्या दुखण्याकडे दुर्लक्ष करू नका',
    ],
    affirmation: 'माझ्या नवकल्पना समाजात सकारात्मक बदल घडवत आहेत. मी यशाच्या नव्या शिखराकडे जात आहे.',
    general: 'नवीन संकल्पना आणि सामाजिक कार्यामध्ये सक्रिय सहभाग घ्याल. बुद्धिकौशल्याने समाजात आदर वाढेल.',
    career: 'सांघिक कामात तुमचे योगदान महत्त्वाचे ठरेल. तांत्रिक विषयात प्रगतीचे दालन उघडेल.',
    finance: 'आर्थिक ओघ समाधानकारक राहील. सामाजिक किंवा परोपकारी कामावर खर्च करण्याचे समाधान मिळेल.',
    family: 'मित्रमंडळी आणि परिवारासोबत स्नेहभोजनाचा आनंद घ्याल. मन मोकळे आणि प्रसन्न राहील.',
    health: 'रक्तभिसरण आणि पायांची निगा राखा. संध्याकाळी प्राणायाम करा.',
    luckyColor: 'जांभळा व निळा (Purple & Royal Blue)',
    luckyNumber: '8 आणि 11',
    shubhMuhurat: 'दुपारी 01:15 ते 02:45',
    remedyMantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    recommendedPuja: 'Maha Mrityunjaya Jaap',
  },
  {
    id: 'meen',
    name: 'Meen (Pisces)',
    marathiName: 'मीन',
    symbol: '♓',
    lord: 'Guru (Jupiter)',
    element: 'Jal (Water)',
    luckScore: 93,
    luckLabel: 'आध्यात्मिक आनंद व समृद्धी (Spiritual Bliss & Luck)',
    aspectScores: { love: 94, career: 91, finance: 92, health: 90 },
    panchang: {
      tithi: 'शुक्ल अष्टमी',
      nakshatra: 'शतभिषा / पूर्वाभाद्रपदा',
      shubhChoghadiya: 'अमृत (09:30 AM - 11:15 AM)',
      rahuKaal: 'सकाळी 09:00 ते 10:30',
    },
    dos: [
      'ध्यान, जप आणि ईशचिंतनात काही वेळ व्यतीत करा',
      'माशांना पिठाचे गोळे खाऊ घाला किंवा जलदान करा',
      'सर्जनशील किंवा कलात्मक प्रकल्पात काम करा',
    ],
    donts: [
      'अवास्तव स्वप्नांमध्ये वाहवत जाणे टाळा',
      'कागदपत्रे तपासल्याशिवाय कोणावरही विश्वास ठेवू नका',
      'पुरेशी झोप टाळू नका',
    ],
    affirmation: 'ईश्वराचे आशीर्वाद माझ्यासोबत आहेत. माझे अंतर्मन मला योग्य मार्गावर चालण्याची शक्ती देत आहे.',
    general: 'अंतर्मनाचा आवाज ऐका. अध्यात्म, कला आणि संगीतात मनाला शांती लाभेल. तीर्थक्षेत्र भेटीचा योग येईल.',
    career: 'परदेश किंवा दूरच्या शहराशी संबंधित कामात प्रगती. सर्जनशील कामांमध्ये मोठा वाव मिळेल.',
    finance: 'आर्थिक नियोजन चोख ठेवा. अनपेक्षित लाभ मिळण्याचे शुभ संकेत आहेत.',
    family: 'घरात प्रेम आणि आपुलकीचे वातावरण राहील. लहान मुलांसोबत रमून जाल.',
    health: 'पुरेशी झोप घ्या. जास्त विचार करणे टाळा आणि मन शांत ठेवा.',
    luckyColor: 'सोनेरी पिवळा व समुद्राचा रंग (Golden Yellow)',
    luckyNumber: '3 आणि 7',
    shubhMuhurat: 'सकाळी 09:30 ते 11:15',
    remedyMantra: 'ॐ बृं बृहस्पतये नमः',
    recommendedPuja: 'Rudrabhishek',
  },
];

export const DailyHoroscopeModal: React.FC<DailyHoroscopeModalProps> = ({
  visible,
  onClose,
  onBookPuja,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedRashi, setSelectedRashi] = useState<RashiData>(RASHIS[0]);
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'CAREER' | 'FINANCE' | 'DOS_DONTS' | 'REMEDIES'>('OVERVIEW');
  const [dayOffset, setDayOffset] = useState<'YESTERDAY' | 'TODAY' | 'TOMORROW'>('TODAY');

  // Dynamic date calculations based on chosen day
  const targetDate = new Date();
  if (dayOffset === 'YESTERDAY') targetDate.setDate(targetDate.getDate() - 1);
  if (dayOffset === 'TOMORROW') targetDate.setDate(targetDate.getDate() + 1);

  const displayDateString = targetDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const displayLuckScore =
    dayOffset === 'YESTERDAY'
      ? Math.max(70, selectedRashi.luckScore - 3)
      : dayOffset === 'TOMORROW'
      ? Math.min(99, selectedRashi.luckScore + 2)
      : selectedRashi.luckScore;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconCircle}>
                <Ionicons name="sunny" size={20} color="#D97706" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Daily Horoscope (दैनिक राशीभविष्य)</Text>
                <Text style={styles.headerSubtitle}>
                  {dayOffset === 'TODAY' ? 'आजचे राशीभविष्य' : dayOffset === 'TOMORROW' ? 'उद्याचे राशीभविष्य' : 'कालचे फलकथन'} • {displayDateString}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Day Selector Pills */}
          <View style={styles.daySelectorRow}>
            {(['YESTERDAY', 'TODAY', 'TOMORROW'] as const).map((day) => (
              <TouchableOpacity
                key={day}
                style={[styles.dayPill, dayOffset === day && styles.dayPillActive]}
                onPress={() => setDayOffset(day)}
                activeOpacity={0.8}
              >
                <Text style={[styles.dayPillText, dayOffset === day && styles.dayPillTextActive]}>
                  {day === 'YESTERDAY' ? 'काल (Yesterday)' : day === 'TODAY' ? 'आज (Today Live)' : 'उद्या (Tomorrow)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Horizontal Rashi Carousel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rashiScroll}
          >
            {RASHIS.map((rashi) => {
              const isSelected = selectedRashi.id === rashi.id;
              return (
                <TouchableOpacity
                  key={rashi.id}
                  style={[styles.rashiChip, isSelected && styles.rashiChipSelected]}
                  onPress={() => setSelectedRashi(rashi)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.rashiSymbol, isSelected && styles.rashiSymbolSelected]}>
                    {rashi.symbol}
                  </Text>
                  <Text style={[styles.rashiName, isSelected && styles.rashiNameSelected]}>
                    {rashi.marathiName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Main Selected Rashi Details */}
          <ScrollView contentContainerStyle={styles.contentScroll} showsVerticalScrollIndicator={false}>
            {/* Hero Rashi Card with Fortune Index */}
            <View style={styles.heroRashiCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.rashiHeroSymbolBox}>
                  <Text style={styles.rashiHeroSymbolText}>{selectedRashi.symbol}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <View style={styles.rashiTitleBadge}>
                    <Text style={styles.rashiLordBadgeText}>स्वामी: {selectedRashi.lord}</Text>
                  </View>
                  <Text style={styles.rashiHeroName}>{selectedRashi.name}</Text>
                  <Text style={styles.rashiMarathiHero}>{selectedRashi.marathiName} राशी • तत्त्व: {selectedRashi.element}</Text>
                </View>
              </View>

              {/* Luck Score Meter Banner */}
              <View style={styles.luckGaugeContainer}>
                <View style={styles.luckHeaderRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="sparkles" size={16} color="#D97706" />
                    <Text style={styles.luckGaugeTitle}>आजचा महाभाग्य निर्देशांक (Fortune Index)</Text>
                  </View>
                  <Text style={styles.luckPercentText}>{displayLuckScore}%</Text>
                </View>
                <View style={styles.progressBarBackground}>
                  <View style={[styles.progressBarFill, { width: `${displayLuckScore}%` }]} />
                </View>
                <Text style={styles.luckStatusText}>✨ {selectedRashi.luckLabel}</Text>
              </View>

              {/* 4 Life Aspect Score Cards */}
              <View style={styles.aspectsGrid}>
                <View style={styles.aspectCard}>
                  <View style={styles.aspectCardHeader}>
                    <Ionicons name="heart" size={14} color="#E11D48" />
                    <Text style={styles.aspectCardTitle}>प्रेम व नाते</Text>
                  </View>
                  <Text style={styles.aspectScoreVal}>{selectedRashi.aspectScores.love}%</Text>
                  <View style={styles.aspectMiniBar}>
                    <View style={[styles.aspectMiniFill, { width: `${selectedRashi.aspectScores.love}%`, backgroundColor: '#E11D48' }]} />
                  </View>
                </View>

                <View style={styles.aspectCard}>
                  <View style={styles.aspectCardHeader}>
                    <Ionicons name="briefcase" size={14} color="#2563EB" />
                    <Text style={styles.aspectCardTitle}>करिअर</Text>
                  </View>
                  <Text style={styles.aspectScoreVal}>{selectedRashi.aspectScores.career}%</Text>
                  <View style={styles.aspectMiniBar}>
                    <View style={[styles.aspectMiniFill, { width: `${selectedRashi.aspectScores.career}%`, backgroundColor: '#2563EB' }]} />
                  </View>
                </View>

                <View style={styles.aspectCard}>
                  <View style={styles.aspectCardHeader}>
                    <Ionicons name="cash" size={14} color="#16A34A" />
                    <Text style={styles.aspectCardTitle}>आर्थिक स्थिती</Text>
                  </View>
                  <Text style={styles.aspectScoreVal}>{selectedRashi.aspectScores.finance}%</Text>
                  <View style={styles.aspectMiniBar}>
                    <View style={[styles.aspectMiniFill, { width: `${selectedRashi.aspectScores.finance}%`, backgroundColor: '#16A34A' }]} />
                  </View>
                </View>

                <View style={styles.aspectCard}>
                  <View style={styles.aspectCardHeader}>
                    <Ionicons name="fitness" size={14} color="#059669" />
                    <Text style={styles.aspectCardTitle}>आरोग्य</Text>
                  </View>
                  <Text style={styles.aspectScoreVal}>{selectedRashi.aspectScores.health}%</Text>
                  <View style={styles.aspectMiniBar}>
                    <View style={[styles.aspectMiniFill, { width: `${selectedRashi.aspectScores.health}%`, backgroundColor: '#059669' }]} />
                  </View>
                </View>
              </View>

              {/* Quick Key Metrics */}
              <View style={styles.quickMetricsRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>शुभ रंग (Color)</Text>
                  <Text style={styles.metricValue}>{selectedRashi.luckyColor}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>शुभ अंक (Number)</Text>
                  <Text style={styles.metricValue}>{selectedRashi.luckyNumber}</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>शुभ वेळ (Muhurat)</Text>
                  <Text style={styles.metricValue}>{selectedRashi.shubhMuhurat}</Text>
                </View>
              </View>
            </View>

            {/* Live Vedic Panchang Snapshot Card */}
            <View style={styles.panchangCard}>
              <View style={styles.panchangHeader}>
                <Ionicons name="calendar-outline" size={16} color="#B45309" />
                <Text style={styles.panchangTitle}>आजचे वैदिक पंचांग (Vedic Panchang)</Text>
              </View>
              <View style={styles.panchangGrid}>
                <View style={styles.panchangItem}>
                  <Text style={styles.panchangLabel}>तिथी (Tithi)</Text>
                  <Text style={styles.panchangVal}>{selectedRashi.panchang.tithi}</Text>
                </View>
                <View style={styles.panchangItem}>
                  <Text style={styles.panchangLabel}>नक्षत्र (Nakshatra)</Text>
                  <Text style={styles.panchangVal}>{selectedRashi.panchang.nakshatra}</Text>
                </View>
                <View style={styles.panchangItem}>
                  <Text style={styles.panchangLabel}>शुभ चौघडिया (Auspicious)</Text>
                  <Text style={[styles.panchangVal, { color: '#15803D' }]}>{selectedRashi.panchang.shubhChoghadiya}</Text>
                </View>
                <View style={styles.panchangItem}>
                  <Text style={styles.panchangLabel}>राहु काळ (अशुभ काळ टाळा)</Text>
                  <Text style={[styles.panchangVal, { color: '#B91C1C' }]}>{selectedRashi.panchang.rahuKaal}</Text>
                </View>
              </View>
            </View>

            {/* Inner Content Tabs */}
            <View style={styles.tabsRow}>
              {[
                { key: 'OVERVIEW', label: 'सामान्य' },
                { key: 'CAREER', label: 'करिअर' },
                { key: 'FINANCE', label: 'वित्त' },
                { key: 'DOS_DONTS', label: 'काय करावे' },
                { key: 'REMEDIES', label: 'उपाय/पूजा' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
                  onPress={() => setActiveTab(tab.key as any)}
                >
                  <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tab Specific Views */}
            {activeTab === 'OVERVIEW' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="sparkles" size={16} color={colors.primary} />
                  <Text style={styles.sectionTitle}>दिवसाचे फलकथन (Daily Prediction)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.general}</Text>

                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <Ionicons name="heart" size={16} color="#E11D48" />
                  <Text style={styles.sectionTitle}>कौटुंबिक व प्रेम जीवन (Family & Harmony)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.family}</Text>

                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <Ionicons name="fitness" size={16} color="#059669" />
                  <Text style={styles.sectionTitle}>आरोग्य व ऊर्जा (Health & Wellness)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.health}</Text>

                {/* Daily Sacred Affirmation */}
                <View style={styles.affirmationBox}>
                  <Ionicons name="leaf-outline" size={18} color="#047857" style={{ marginBottom: 4 }} />
                  <Text style={styles.affirmationTitle}>आजचा सकारात्मक संकल्प (Daily Affirmation)</Text>
                  <Text style={styles.affirmationText}>"{selectedRashi.affirmation}"</Text>
                </View>
              </View>
            )}

            {activeTab === 'CAREER' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="briefcase" size={16} color="#2563EB" />
                  <Text style={styles.sectionTitle}>नोकरी व व्यवसाय (Career & Growth)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.career}</Text>
                <View style={styles.tipBox}>
                  <Ionicons name="bulb-outline" size={16} color="#2563EB" />
                  <Text style={styles.tipText}>
                    आज नवीन प्रस्ताव सादर करण्यासाठी आणि वरिष्ठांशी संवाद साधण्यासाठी शुभ वेळ अनुकूल आहे.
                  </Text>
                </View>
              </View>
            )}

            {activeTab === 'FINANCE' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="cash" size={16} color="#16A34A" />
                  <Text style={styles.sectionTitle}>आर्थिक स्थिती व गुंतवणूक (Wealth & Money)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.finance}</Text>
                <View style={styles.tipBox}>
                  <Ionicons name="shield-checkmark-outline" size={16} color="#15803D" />
                  <Text style={styles.tipText}>
                    दीर्घकालीन गुंतवणुकीतून उत्तम लाभ होईल. राहु काळात अचानक निर्णय घेणे टाळावे.
                  </Text>
                </View>
              </View>
            )}

            {activeTab === 'DOS_DONTS' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-circle" size={16} color="#15803D" />
                  <Text style={[styles.sectionTitle, { color: '#15803D' }]}>आज काय करावे (Do's for Today)</Text>
                </View>
                {selectedRashi.dos.map((item, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Ionicons name="checkmark-done" size={16} color="#15803D" style={{ marginTop: 2 }} />
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}

                <View style={[styles.sectionHeader, { marginTop: 18 }]}>
                  <Ionicons name="close-circle" size={16} color="#B91C1C" />
                  <Text style={[styles.sectionTitle, { color: '#B91C1C' }]}>आज काय टाळावे (Don'ts for Today)</Text>
                </View>
                {selectedRashi.donts.map((item, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Ionicons name="close" size={16} color="#B91C1C" style={{ marginTop: 2 }} />
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'REMEDIES' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="flame" size={16} color="#D97706" />
                  <Text style={styles.sectionTitle}>आजचा सिद्ध शांती मंत्र (Sacred Remedy Mantra)</Text>
                </View>
                <View style={styles.mantraBox}>
                  <Text style={styles.mantraText}>{selectedRashi.remedyMantra}</Text>
                  <Text style={styles.mantraSub}>सकाळी किंवा संध्याकाळी १०८ वेळा जप करा</Text>
                </View>

                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
                  <Text style={styles.sectionTitle}>शिफारस केलेली वैदिक पूजा (Recommended Puja)</Text>
                </View>
                <Text style={styles.sectionBodyText}>
                  ग्रहदोषांचे निवारण व भाग्यवृद्धीसाठी खालील शास्त्रोक्त पूजा अत्यंत फलदायी आहे.
                </Text>

                <TouchableOpacity
                  style={styles.bookPujaBtn}
                  activeOpacity={0.85}
                  onPress={() => {
                    onClose();
                    if (onBookPuja) onBookPuja(selectedRashi.recommendedPuja);
                  }}
                >
                  <Ionicons name="calendar-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.bookPujaBtnText}>Book {selectedRashi.recommendedPuja}</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={{ height: 30 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFDF9',
    marginTop: Platform.OS === 'ios' ? 44 : 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8D6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#8A7A70',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 18,
    backgroundColor: '#F7EFE6',
  },
  daySelectorRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFF8EC',
    gap: 8,
  },
  dayPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBDCCB',
    alignItems: 'center',
  },
  dayPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B584E',
  },
  dayPillTextActive: {
    color: '#FFFFFF',
  },
  rashiScroll: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  rashiChip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE3D3',
    minWidth: 64,
  },
  rashiChipSelected: {
    backgroundColor: '#7A1C28',
    borderColor: '#7A1C28',
  },
  rashiSymbol: {
    fontSize: 18,
    color: '#9C2A2A',
  },
  rashiSymbolSelected: {
    color: '#FDE68A',
  },
  rashiName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A3B32',
    marginTop: 2,
  },
  rashiNameSelected: {
    color: '#FFFFFF',
  },
  contentScroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  heroRashiCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBDCCB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rashiHeroSymbolBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rashiHeroSymbolText: {
    fontSize: 28,
    color: '#DC2626',
  },
  rashiTitleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#FDE68A',
    marginBottom: 4,
  },
  rashiLordBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B45309',
  },
  rashiHeroName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#26201E',
  },
  rashiMarathiHero: {
    fontSize: 13,
    color: '#7C6B5E',
    marginTop: 1,
  },
  luckGaugeContainer: {
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  luckHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  luckGaugeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  luckPercentText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#B45309',
  },
  progressBarBackground: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FDE68A',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#D97706',
  },
  luckStatusText: {
    fontSize: 11,
    color: '#78350F',
    fontWeight: '600',
    marginTop: 6,
  },
  aspectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  aspectCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#FAF5EE',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#EFE3D3',
  },
  aspectCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  aspectCardTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#554740',
  },
  aspectScoreVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#26201E',
    marginTop: 2,
  },
  aspectMiniBar: {
    height: 4,
    backgroundColor: '#E5D8C8',
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  aspectMiniFill: {
    height: '100%',
    borderRadius: 2,
  },
  quickMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFDF5',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#F6E7CB',
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: '80%',
    backgroundColor: '#EBDCCB',
    alignSelf: 'center',
  },
  metricLabel: {
    fontSize: 10,
    color: '#8A7A70',
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7A1C28',
    marginTop: 2,
    textAlign: 'center',
  },
  panchangCard: {
    backgroundColor: '#FFFBF5',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#F5E6D3',
  },
  panchangHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  panchangTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B45309',
  },
  panchangGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  panchangItem: {
    width: '47%',
  },
  panchangLabel: {
    fontSize: 10,
    color: '#8C7A6B',
    fontWeight: '600',
  },
  panchangVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2F2F',
    marginTop: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#F5ECE1',
    borderRadius: 12,
    padding: 3,
    marginTop: 14,
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7C6B5E',
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE3D3',
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B2F2F',
  },
  sectionBodyText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#554740',
  },
  affirmationBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
  },
  affirmationTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
    marginBottom: 2,
  },
  affirmationText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#047857',
    textAlign: 'center',
    lineHeight: 18,
  },
  tipBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    alignItems: 'center',
    gap: 8,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 18,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#4B3F38',
  },
  mantraBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FCD34D',
    alignItems: 'center',
    marginVertical: 6,
  },
  mantraText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#92400E',
    textAlign: 'center',
  },
  mantraSub: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 4,
  },
  bookPujaBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  bookPujaBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
