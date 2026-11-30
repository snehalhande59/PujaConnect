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

interface YearlyHoroscopeModalProps {
  visible: boolean;
  onClose: () => void;
  onBookPuja?: (pujaTitle: string) => void;
}

interface YearlyRashiData {
  id: string;
  name: string;
  marathiName: string;
  symbol: string;
  lord: string;
  element: string;
  yearTheme: string;
  overview: string;
  careerFinance: string;
  loveFamily: string;
  healthWellness: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  keyAuspiciousMonths: string;
  recommendedPuja: string;
  pujaReason: string;
}

const YEARLY_RASHIS: YearlyRashiData[] = [
  {
    id: 'mesh',
    name: 'Mesh (Aries)',
    marathiName: 'मेष',
    symbol: '♈',
    lord: 'Mangal (Mars)',
    element: 'Agni (Fire)',
    yearTheme: 'संधी आणि पदोन्नतीचे वर्ष (Year of Growth & Ascension)',
    overview: '२०२६-२७ हे वर्ष मेष राशीच्या व्यक्तींसाठी प्रगतीचे आणि आत्मविश्वासाचे ठरेल. गुरूचे तृतीय व चतुर्थ भ्रमण नवीन कौशल्ये विकसित करण्यास मदत करेल.',
    careerFinance: 'नोकरीत पदोन्नती आणि व्यवसायात नवीन शाखा उघडण्याचे योग. मे ते सप्टेंबर दरम्यान आर्थिक उत्पन्नात मोठी तेजी येईल. रिअल इस्टेटमध्ये गुंतवणूक फलदायी.',
    loveFamily: 'कुटुंबात शुभकार्ये घडतील. वैवाहिक जीवनात सुसंवाद राहील. अविवाहितांना योग्य जोडीदार मिळण्याचे शुभ योग.',
    healthWellness: 'ऊर्जा उत्तम राहील. मात्र रक्तदाब आणि पित्ताच्या तक्रारींकडे दुर्लक्ष करू नका. नियमित प्राणायाम करा.',
    q1: 'जानेवारी - मार्च: नवीन प्रकल्पांची सुरुवात, सहकाऱ्यांचे सहकार्य.',
    q2: 'एप्रिल - जून: आर्थिक आवक वाढेल, लांबच्या प्रवासाचे योग.',
    q3: 'जुलै - सप्टेंबर: करिअरमध्ये स्थैर्य, कौटुंबिक आनंदोत्सव.',
    q4: 'ऑक्टोबर - डिसेंबर: वर्षाअखेर आध्यात्मिक उन्नती व धनसंचय.',
    keyAuspiciousMonths: 'मे, ऑगस्ट, नोव्हेंबर',
    recommendedPuja: 'Navgraha Shanti',
    pujaReason: 'गुरू व मंगळ ग्रहांच्या शुभ प्रभावात वृद्धी करण्यासाठी व अडथळे दूर करण्यासाठी.',
  },
  {
    id: 'vrishabh',
    name: 'Vrishabh (Taurus)',
    marathiName: 'वृषभ',
    symbol: '♉',
    lord: 'Shukra (Venus)',
    element: 'Prithvi (Earth)',
    yearTheme: 'आर्थिक स्थैर्य आणि कौटुंबिक समृद्धी (Stability & Wealth)',
    overview: 'शुक्राचे अधिष्ठान असल्याने भौतिक सुखांमध्ये वाढ होईल. कल्पकता आणि कलागुणांना वाव मिळून सामाजिक पत वाढेल.',
    careerFinance: 'स्थावर मालमत्ता आणि वाहन खरेदीचे प्रबळ योग. भागीदारीतील जुने वाद संपुष्टात येतील. नवीन उत्पन्नाचे स्त्रोत सुरू होतील.',
    loveFamily: 'दांपत्य जीवनात गोडवा टिकून राहील. कुटुंबातील मुलांच्या शिक्षणासाठी व यशासाठी उत्तम काळ.',
    healthWellness: 'घसा आणि छातीच्या विकारांपासून सावध राहा. खाण्यापिण्यात पथ्ये पाळणे आवश्यक राहील.',
    q1: 'जानेवारी - मार्च: बचतीचे नियोजन, कौटुंबिक शांती.',
    q2: 'एप्रिल - जून: व्यवसायात अनपेक्षित नफा आणि पदोन्नती.',
    q3: 'जुलै - सप्टेंबर: संपत्तीचे व्यवहार यशस्वी, प्रवास आनंददायी.',
    q4: 'ऑक्टोबर - डिसेंबर: उत्सव, सण आणि समृद्धीचे दिवस.',
    keyAuspiciousMonths: 'फेब्रुवारी, जून, ऑक्टोबर',
    recommendedPuja: 'Maha Lakshmi Puja',
    pujaReason: 'शुक्र ग्रहाची अनुकूलता मिळवण्यासाठी आणि शाश्वत संपत्ती वृद्धीसाठी.',
  },
  {
    id: 'mithun',
    name: 'Mithun (Gemini)',
    marathiName: 'मिथुन',
    symbol: '♊',
    lord: 'Budha (Mercury)',
    element: 'Vayu (Air)',
    yearTheme: 'बौद्धिक उत्कर्ष व नवीन क्षितिजे (Intellectual Mastery)',
    overview: 'गुरूचे तुमच्याच राशीत आगमन होत असल्याने आत्मविकास, शिक्षण आणि बौद्धिक क्षेत्रात ऐतिहासिक यश प्राप्त होईल.',
    careerFinance: 'आयटी, मिडिया, संशोधन व व्यापारात मोठी झेप. परदेशी संपर्क फायद्याचे ठरतील. जुनी उधारी वसूल होईल.',
    loveFamily: 'नातेसंबंधांमध्ये परिपक्वता येईल. भावंडांचे पूर्ण सहकार्य लाभेल. घरात धार्मिक विधी संपन्न होतील.',
    healthWellness: 'मानसिक ताणतणाव पूर्णपणे निवळेल. मज्जासंस्थेचे आरोग्य चांगले ठेवण्यासाठी पुरेशी झोप घ्या.',
    q1: 'जानेवारी - मार्च: कल्पकतेला गती, नवीन संधींची चाहूल.',
    q2: 'एप्रिल - जून: गुरूचे भ्रमण सुरू, भाग्याचा प्रचंड उदय.',
    q3: 'जुलै - सप्टेंबर: व्यावसायिक करारांवर स्वाक्षऱ्या आणि नफा.',
    q4: 'ऑक्टोबर - डिसेंबर: सामाजिक प्रतिष्ठा आणि पुरस्कार.',
    keyAuspiciousMonths: 'मार्च, जुलै, डिसेंबर',
    recommendedPuja: 'Satyanarayan Katha',
    pujaReason: 'गुरू-बुध योगाला बळकट करून भाग्यवृद्धी व घरात सुख-शांती आणण्यासाठी.',
  },
  {
    id: 'karka',
    name: 'Karka (Cancer)',
    marathiName: 'कर्क',
    symbol: '♋',
    lord: 'Chandra (Moon)',
    element: 'Jal (Water)',
    yearTheme: 'आध्यात्मिक शांती आणि पुनरुत्थान (Spiritual Peace)',
    overview: 'गेल्या काही काळातील संघर्ष संपून मानसिक शांतता आणि भावनिक स्थैर्य लाभेल. अंतर्मनाचा विकास होईल.',
    careerFinance: 'नोकरीत सुरक्षितता वाटेल. खर्चावर नियंत्रण ठेवावे लागेल. गुप्त शत्रूंचा बिमोड होईल.',
    loveFamily: 'आई-वडिलांचे आशीर्वाद फलदायी ठरतील. संततीकडून अत्यंत अभिमानास्पद यश मिळेल.',
    healthWellness: 'पचनसंस्था आणि पाण्याची शुद्धता राखा. जलतत्वाचे संतुलन साधण्यासाठी ध्यानधारणा करा.',
    q1: 'जानेवारी - मार्च: जुन्या समस्यांवर तोडगा, आत्मचिंतन.',
    q2: 'एप्रिल - जून: तीर्थयात्रा आणि अध्यात्मिक कार्यात सहभाग.',
    q3: 'जुलै - सप्टेंबर: आर्थिक आवक नियमित आणि समाधानाचा काळ.',
    q4: 'ऑक्टोबर - डिसेंबर: कौटुंबिक सौख्य आणि नवीन वाहन खरेदी.',
    keyAuspiciousMonths: 'जानेवारी, जुलै, नोव्हेंबर',
    recommendedPuja: 'Rudrabhishek',
    pujaReason: 'चंद्र दोषांचे शमन आणि महादेवाच्या कृपेने मनःशांती व आरोग्य प्राप्त करण्यासाठी.',
  },
  {
    id: 'simha',
    name: 'Simha (Leo)',
    marathiName: 'सिंह',
    symbol: '♌',
    lord: 'Surya (Sun)',
    element: 'Agni (Fire)',
    yearTheme: 'प्रशासकीय विजय आणि सन्मान (Royal Success & Fame)',
    overview: 'सूर्याचे तेज तुमच्या कार्यात चमकेल. सरकारी कामे, न्यायालयीन खटले आणि सार्वजनिक जीवनात तुमचा विजय निश्चित होईल.',
    careerFinance: 'नेतृत्व पदे मिळतील. व्यवसायात मोठ्या कंपन्यांसोबत करार होतील. धनलाभाचे अनेक योग.',
    loveFamily: 'अहंकार बाजूला ठेवल्यास कौटुंबिक सौख्य अत्युच्च राहील. जोडीदाराच्या नावावर केलेल्या कामात यश.',
    healthWellness: 'हृदय आणि डोळ्यांची काळजी घ्या. नियमित सूर्य नमस्कार करणे आवश्यक.',
    q1: 'जानेवारी - मार्च: प्रशासकीय कामे मार्गी लागतील.',
    q2: 'एप्रिल - जून: मोठे आर्थिक लाभ, सामाजिक प्रतिष्ठा.',
    q3: 'जुलै - सप्टेंबर: राजकीय वा सामाजिक प्रभाव वाढेल.',
    q4: 'ऑक्टोबर - डिसेंबर: कुटुंबात आनंदी वातावरण व सण-उत्सव.',
    keyAuspiciousMonths: 'एप्रिल, ऑगस्ट, ऑक्टोबर',
    recommendedPuja: 'Maha Rudrabhishek',
    pujaReason: 'सूर्याचे बळ द्विगुणित करण्यासाठी आणि सर्व कार्यात निर्विघ्न यश मिळवण्यासाठी.',
  },
  {
    id: 'kanya',
    name: 'Kanya (Virgo)',
    marathiName: 'कन्या',
    symbol: '♍',
    lord: 'Budha (Mercury)',
    element: 'Prithvi (Earth)',
    yearTheme: 'परिश्रमांचे फळ आणि प्रगती (Fruition of Efforts)',
    overview: 'तुमचे सूक्ष्म नियोजन आणि चिकाटी या वर्षी अद्भुत फळ देईल. कठीण आव्हाने लीलया पेलू शकाल.',
    careerFinance: 'नोकरीत महत्त्वाची बढती. बँक बॅलन्स वाढेल आणि जुनी देणी पूर्णपणे फेडली जातील.',
    loveFamily: 'घरातील वातावरण सुसंवादी राहील. नातेवाईकांमधील जुने गैरसमज दूर होतील.',
    healthWellness: 'पोटाचे विकार आणि ऍलर्जीकडे लक्ष द्या. सात्विक व ताजा आहार घेणे हिताचे.',
    q1: 'जानेवारी - मार्च: आर्थिक नियोजनाची अंमलबजावणी.',
    q2: 'एप्रिल - जून: पदोन्नती व नवीन जबाबदाऱ्या.',
    q3: 'जुलै - सप्टेंबर: घर नूतनीकरण व कौटुंबिक खरेदी.',
    q4: 'ऑक्टोबर - डिसेंबर: परदेश किंवा लांबच्या प्रवासाचे योग.',
    keyAuspiciousMonths: 'मे, सप्टेंबर, डिसेंबर',
    recommendedPuja: 'Ganesh Puja',
    pujaReason: 'बुधाच्या कृपेने बुद्धी आणि संभाषणात यश व सर्व संकटांचे निवारण करण्यासाठी.',
  },
  {
    id: 'tula',
    name: 'Tula (Libra)',
    marathiName: 'तूळ',
    symbol: '♎',
    lord: 'Shukra (Venus)',
    element: 'Vayu (Air)',
    yearTheme: 'सौहार्द, भागीदारी व भरभराट (Harmony & Partnerships)',
    overview: 'जीवनातील सर्व अंगांमध्ये समतोल साधाल. नवीन मित्र, व्यावसायिक भागीदार आणि वैवाहिक सौख्यासाठी वर्ष उत्तम राहील.',
    careerFinance: 'व्यापारात मोठी झेप. आयात-निर्यात, फॅशन किंवा खाद्य व्यवसायात भरघोस नफा मिळेल.',
    loveFamily: 'अविवाहितांचे विवाह ठरतील. घरात मांगल्याचे वातावरण राहील.',
    healthWellness: 'किडनी आणि कंबरेचे आरोग्य जपा. नियमित पाणी पिणे आणि व्यायाम ठेवा.',
    q1: 'जानेवारी - मार्च: भागीदारीत नवीन उपक्रम.',
    q2: 'एप्रिल - जून: विवाह व शुभकार्य ठरण्याचे संकेत.',
    q3: 'जुलै - सप्टेंबर: आर्थिक सुबत्ता आणि परदेश प्रवास.',
    q4: 'ऑक्टोबर - डिसेंबर: यश आणि मनःशांती.',
    keyAuspiciousMonths: 'मार्च, ऑक्टोबर, नोव्हेंबर',
    recommendedPuja: 'Lakshmi Puja',
    pujaReason: 'शुक्राची कृपा मिळवण्यासाठी आणि धनसंपदा वृद्धीसाठी.',
  },
  {
    id: 'vrishchik',
    name: 'Vrishchik (Scorpio)',
    marathiName: 'वृश्चिक',
    symbol: '♏',
    lord: 'Mangal (Mars)',
    element: 'Jal (Water)',
    yearTheme: 'परिवर्तन आणि अभूतपूर्व विजय (Transformation & Triumph)',
    overview: 'जीवनातील जुने अडथळे पूर्णपणे नष्ट होऊन नवीन ध्येयांची प्राप्ती होईल. गुप्त सामर्थ्य प्रकट होईल.',
    careerFinance: 'संशोधन, पोलीस, डिफेन्स किंवा तांत्रिक क्षेत्रात मोठी ओळख. वडिलोपार्जित संपत्तीचे लाभ.',
    loveFamily: 'भावनिक जवळीक वाढेल. कुटुंबात जुने वाद मिटून एकोपा निर्माण होईल.',
    healthWellness: 'सांधे आणि हाडांची निगा राखा. योग व ध्यानसाधनेने आत्मिक शांती अनुभवाल.',
    q1: 'जानेवारी - मार्च: जुन्या संकटांचा अंत, नवी उमेद.',
    q2: 'एप्रिल - जून: आर्थिक आवक वेगाने वाढेल.',
    q3: 'जुलै - सप्टेंबर: शत्रूंवर विजय आणि सामाजिक प्रतिष्ठा.',
    q4: 'ऑक्टोबर - डिसेंबर: कौटुंबिक उत्सव आणि देवदर्शन.',
    keyAuspiciousMonths: 'जानेवारी, नोव्हेंबर, डिसेंबर',
    recommendedPuja: 'Maha Mrityunjaya Jaap',
    pujaReason: 'मंगळाचे अशुभ प्रभाव दूर करण्यासाठी आणि आरोग्य-दीर्घायुष्य प्राप्तीसाठी.',
  },
  {
    id: 'dhanu',
    name: 'Dhanu (Sagittarius)',
    marathiName: 'धनु',
    symbol: '♐',
    lord: 'Guru (Jupiter)',
    element: 'Agni (Fire)',
    yearTheme: 'भाग्योदय आणि ज्ञानाचा विस्तार (Fortune & Spiritual Awakening)',
    overview: 'बृहस्पतीच्या शुभ दृष्टीने जीवनात सकारात्मक क्रांती घडेल. धर्म, संस्कृती आणि शिक्षण क्षेत्रात अग्रगण्य स्थान.',
    careerFinance: 'सल्लागार, शिक्षक, वकील किंवा व्यवस्थापकीय पदांवर मोठे यश. उत्पन्नात सातत्य राहील.',
    loveFamily: 'कुटुंबात लहान बाळाचे आगमन किंवा लग्नकार्य ठरेल. घरात सुख-शांती वास करेल.',
    healthWellness: 'लिव्हर आणि लठ्ठपणाची समस्या टाळा. सात्विक आहार आणि नियमित चालणे आवश्यक.',
    q1: 'जानेवारी - मार्च: धार्मिक कार्ये व तीर्थयात्रा.',
    q2: 'एप्रिल - जून: करिअरमध्ये भरभराट व धनलाभ.',
    q3: 'जुलै - सप्टेंबर: उच्च शिक्षणात यश व नवीन संपर्क.',
    q4: 'ऑक्टोबर - डिसेंबर: आत्मिक समाधान व कौटुंबिक सुख.',
    keyAuspiciousMonths: 'फेब्रुवारी, जून, सप्टेंबर',
    recommendedPuja: 'Satyanarayan Havan',
    pujaReason: 'गुरूच्या शुभ आशीर्वादाने भाग्योदय जलद गतीने घडवून आणण्यासाठी.',
  },
  {
    id: 'makar',
    name: 'Makar (Capricorn)',
    marathiName: 'मकर',
    symbol: '♑',
    lord: 'Shani (Saturn)',
    element: 'Prithvi (Earth)',
    yearTheme: 'साडेसातीचा शेवट आणि स्थैर्य (Final Phase & Stabilization)',
    overview: 'साडेसातीचा प्रभाव संपुष्टात आल्यामुळे जीवनाला नवी उभारी मिळेल. प्रलंबित कामे वेगाने पूर्ण होतील.',
    careerFinance: 'बांधकाम, लोखंड, खाणकाम किंवा उद्योगधंद्यात अफाट यश. गुंतवणुकीतून उत्तम परतावा.',
    loveFamily: 'वडिलधाऱ्यांचे मार्गदर्शन लाभेल. घरगुती जीवनात शांतता आणि स्थैर्य लाभेल.',
    healthWellness: 'गुडघे आणि पायांची काळजी घ्या. तीळ तेल किंवा मोहरीच्या तेलाचे मालिश करा.',
    q1: 'जानेवारी - मार्च: मानसिक हलकेपणा आणि नवीन संधी.',
    q2: 'एप्रिल - जून: दीर्घकालीन प्रकल्पांची यशस्वी सुरुवात.',
    q3: 'जुलै - सप्टेंबर: मोठी आर्थिक प्राप्ती आणि संपत्ती खरेदी.',
    q4: 'ऑक्टोबर - डिसेंबर: सामाजिक सन्मान व आनंद.',
    keyAuspiciousMonths: 'जानेवारी, मे, ऑक्टोबर',
    recommendedPuja: 'Shani Shanti Puja',
    pujaReason: 'शनिदेवाची कृपा मिळवून सर्व प्रकारचे कष्ट व संकटे कायमस्वरूपी दूर करण्यासाठी.',
  },
  {
    id: 'kumbh',
    name: 'Kumbh (Aquarius)',
    marathiName: 'कुंभ',
    symbol: '♒',
    lord: 'Shani (Saturn)',
    element: 'Vayu (Air)',
    yearTheme: 'सामाजिक कार्य आणि आत्मपरीक्षण (Innovation & Social Impact)',
    overview: 'आधुनिक तंत्रज्ञान, संशोधन आणि परोपकारी कार्यात तुमचे नाव होईल. लोककल्याणाच्या कामात आघाडीवर राहाल.',
    careerFinance: 'नवे स्टार्टअप किंवा व्यवसायात क्रांती. परदेशी कंपन्यांकडून सहकार्याचा प्रस्ताव येईल.',
    loveFamily: 'मित्रांचे मोठे सहकार्य मिळेल. कौटुंबिक जीवनात संयमाने वागावे लागेल.',
    healthWellness: 'डोकेदुखी आणि निद्रानाशाची समस्या टाळण्यासाठी रात्री मोबाईल वापर कमी करा.',
    q1: 'जानेवारी - मार्च: नवीन संकल्पनांवर भर.',
    q2: 'एप्रिल - जून: व्यावसायिक यश आणि उत्पन्नात वाढ.',
    q3: 'जुलै - सप्टेंबर: प्रवास आणि सामाजिक प्रतिष्ठा.',
    q4: 'ऑक्टोबर - डिसेंबर: कुटुंबासोबत शांततापूर्ण वेळ.',
    keyAuspiciousMonths: 'मार्च, ऑगस्ट, नोव्हेंबर',
    recommendedPuja: 'Navgraha Havan',
    pujaReason: 'शनि व राहू ग्रहांचे संतुलन साधून आरोग्याचे रक्षण करण्यासाठी.',
  },
  {
    id: 'meen',
    name: 'Meen (Pisces)',
    marathiName: 'मीन',
    symbol: '♓',
    lord: 'Guru (Jupiter)',
    element: 'Jal (Water)',
    yearTheme: 'अध्यात्म आणि दैवी संरक्षण (Divine Grace & Fulfillment)',
    overview: 'देवाचा वरदहस्त तुमच्या पाठीशी आहे. कठीण प्रसंगातही अदृश्य शक्ती तुमचे रक्षण करेल.',
    careerFinance: 'परदेशी नोकरी, धार्मिक कार्य किंवा वैद्यकीय क्षेत्रात मोठे यश. अनपेक्षित धनलाभ.',
    loveFamily: 'घरात आनंदाचे वातावरण राहील. मुलांचे प्रश्न मार्गी लागतील.',
    healthWellness: 'पायांची काळजी घ्या. पुरेशी झोप आणि ध्यानधारणा तुमचे आरोग्य उत्तम ठेवेल.',
    q1: 'जानेवारी - मार्च: धार्मिक विधी आणि आत्मिक शांती.',
    q2: 'एप्रिल - जून: आर्थिक आवक समाधानकारक.',
    q3: 'जुलै - सप्टेंबर: नवीन नोकरी किंवा व्यवसायात वृद्धी.',
    q4: 'ऑक्टोबर - डिसेंबर: कौटुंबिक सहल आणि यश.',
    keyAuspiciousMonths: 'फेब्रुवारी, जुलै, डिसेंबर',
    recommendedPuja: 'Rudrabhishek',
    pujaReason: 'शंकराच्या कृपेने सर्व संकटांमधून मुक्ती व इच्छित मनोकामना पूर्तीसाठी.',
  },
];

export const YearlyHoroscopeModal: React.FC<YearlyHoroscopeModalProps> = ({
  visible,
  onClose,
  onBookPuja,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedRashi, setSelectedRashi] = useState<YearlyRashiData>(YEARLY_RASHIS[0]);
  const [activeTab, setActiveTab] = useState<'THEME' | 'QUARTERS' | 'REMEDIES'>('THEME');

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconCircle}>
                <Ionicons name="planet" size={20} color="#7C2D12" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Yearly Horoscope 2026 - 2027</Text>
                <Text style={styles.headerSubtitle}>वार्षिक राशीभविष्य व ग्रहगोचर फलकथन</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Rashi Carousel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rashiScroll}
          >
            {YEARLY_RASHIS.map((rashi) => {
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

          {/* Main Content */}
          <ScrollView contentContainerStyle={styles.contentScroll} showsVerticalScrollIndicator={false}>
            {/* Hero Card */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.rashiHeroSymbolBox}>
                  <Text style={styles.rashiHeroSymbolText}>{selectedRashi.symbol}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.rashiHeroName}>{selectedRashi.name}</Text>
                  <Text style={styles.rashiMarathiHero}>{selectedRashi.marathiName} राशी • स्वामी: {selectedRashi.lord}</Text>
                  <View style={styles.themePill}>
                    <Text style={styles.themePillText}>✦ {selectedRashi.yearTheme}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.auspiciousBox}>
                <Ionicons name="calendar" size={14} color="#B45309" />
                <Text style={styles.auspiciousText}>
                  सर्वात शुभ महिने (Peak Months): <Text style={{ fontWeight: '700' }}>{selectedRashi.keyAuspiciousMonths}</Text>
                </Text>
              </View>
            </View>

            {/* Navigation Tabs */}
            <View style={styles.tabsRow}>
              {[
                { key: 'THEME', label: 'वार्षिक विहंगावलोकन (Overview)' },
                { key: 'QUARTERS', label: 'त्रैमासिक अंदाज (Q1 - Q4)' },
                { key: 'REMEDIES', label: 'वार्षिक उपाय (Remedies)' },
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

            {/* Tab: Overview */}
            {activeTab === 'THEME' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="sparkles" size={16} color={colors.primary} />
                  <Text style={styles.sectionTitle}>वर्ष २०२६-२७ चे मुख्य फलकथन</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.overview}</Text>

                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <Ionicons name="trending-up" size={16} color="#2563EB" />
                  <Text style={styles.sectionTitle}>करिअर, व्यवसाय व संपत्ती (Career & Wealth)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.careerFinance}</Text>

                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <Ionicons name="heart" size={16} color="#E11D48" />
                  <Text style={styles.sectionTitle}>कुटुंब, विवाह व नातेसंबंध (Family & Marriage)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.loveFamily}</Text>

                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <Ionicons name="fitness" size={16} color="#059669" />
                  <Text style={styles.sectionTitle}>आरोग्य व जीवनशैली (Health & Vitality)</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.healthWellness}</Text>
              </View>
            )}

            {/* Tab: Quarters */}
            {activeTab === 'QUARTERS' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="pie-chart" size={16} color={colors.primary} />
                  <Text style={styles.sectionTitle}>४ तिमाहींचा सविस्तर अंदाज (Quarterly Breakdown)</Text>
                </View>

                {[
                  { quarter: 'तिमाही १ (Q1)', desc: selectedRashi.q1, color: '#3B82F6' },
                  { quarter: 'तिमाही २ (Q2)', desc: selectedRashi.q2, color: '#10B981' },
                  { quarter: 'तिमाही ३ (Q3)', desc: selectedRashi.q3, color: '#F59E0B' },
                  { quarter: 'तिमाही ४ (Q4)', desc: selectedRashi.q4, color: '#8B5CF6' },
                ].map((item, idx) => (
                  <View key={idx} style={styles.quarterBox}>
                    <View style={[styles.quarterDot, { backgroundColor: item.color }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.quarterTitle, { color: item.color }]}>{item.quarter}</Text>
                      <Text style={styles.quarterDesc}>{item.desc}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Tab: Remedies */}
            {activeTab === 'REMEDIES' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="flame" size={16} color="#D97706" />
                  <Text style={styles.sectionTitle}>वार्षिक ग्रहशांती व शिफारस केलेली पूजा</Text>
                </View>
                <Text style={styles.sectionBodyText}>{selectedRashi.pujaReason}</Text>

                <View style={styles.remedyBox}>
                  <View style={styles.remedyPujaBadge}>
                    <Text style={styles.remedyPujaBadgeText}>Recommended Ritual</Text>
                  </View>
                  <Text style={styles.remedyPujaTitle}>{selectedRashi.recommendedPuja}</Text>
                  <Text style={styles.remedyPujaSub}>शास्त्रोक्त मंत्रपठण व १००% शुद्ध सामग्रीसह प्रमाणित गुरुजींद्वारे</Text>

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
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#7C2D12',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#8A7A70',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 18,
    backgroundColor: '#F7EFE6',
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
    paddingTop: 4,
  },
  heroCard: {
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
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFF7ED',
    borderWidth: 2,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rashiHeroSymbolText: {
    fontSize: 30,
    color: '#EA580C',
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
  themePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  themePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  auspiciousBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  auspiciousText: {
    fontSize: 12,
    color: '#78350F',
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
  quarterBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FAF5EE',
    padding: 12,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#EFE3D3',
  },
  quarterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  quarterTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  quarterDesc: {
    fontSize: 12,
    color: '#4B3B32',
    lineHeight: 18,
    marginTop: 2,
  },
  remedyBox: {
    backgroundColor: '#FFF8EC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F6E0B8',
    marginTop: 12,
  },
  remedyPujaBadge: {
    backgroundColor: '#7A1C28',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  remedyPujaBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  remedyPujaTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#7A1C28',
  },
  remedyPujaSub: {
    fontSize: 12,
    color: '#7C6B5E',
    marginTop: 4,
    marginBottom: 10,
  },
  bookPujaBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookPujaBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
