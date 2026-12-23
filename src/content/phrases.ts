/** Written by Claude and not yet checked by a native speaker. The screen says so. */
export interface Phrase {
  english: string;
  hindi: string;
  roman: string;
}
export const PHRASES: { topic: "food" | "health" | "travel" | "help"; phrases: Phrase[] }[] = [
  {
    topic: "food",
    phrases: [
      { english: "I am vegetarian. No meat, fish or egg.", hindi: "मैं शाकाहारी हूँ। मांस, मछली या अंडा नहीं।", roman: "Main shakahari hoon. Maans, machhli ya anda nahin." },
      { english: "Please make it without onion and garlic.", hindi: "कृपया बिना प्याज़ और लहसुन के बनाइए।", roman: "Kripya bina pyaaz aur lehsun ke banaiye." },
      { english: "No milk, ghee, curd or paneer, please.", hindi: "कृपया दूध, घी, दही या पनीर नहीं।", roman: "Kripya doodh, ghee, dahi ya paneer nahin." },
      { english: "Less spicy, please.", hindi: "कृपया मिर्च कम डालिए।", roman: "Kripya mirch kam daaliye." },
      { english: "A sealed bottle of water, please.", hindi: "एक सीलबंद पानी की बोतल दीजिए।", roman: "Ek sealband paani ki botal deejiye." },
    ],
  },
  {
    topic: "health",
    phrases: [
      { english: "Please call a doctor.", hindi: "कृपया डॉक्टर को बुलाइए।", roman: "Kripya doctor ko bulaiye." },
      { english: "Where is the nearest hospital?", hindi: "सबसे नज़दीकी अस्पताल कहाँ है?", roman: "Sabse nazdeeki aspataal kahaan hai?" },
      { english: "I need a medicine shop.", hindi: "मुझे दवा की दुकान चाहिए।", roman: "Mujhe dava ki dukaan chahiye." },
      { english: "I need to sit down and rest.", hindi: "मुझे बैठकर आराम करना है।", roman: "Mujhe baithkar aaraam karna hai." },
    ],
  },
  {
    topic: "travel",
    phrases: [
      { english: "Please go by the meter.", hindi: "कृपया मीटर से चलिए।", roman: "Kripya meter se chaliye." },
      { english: "How much is it to go there?", hindi: "वहाँ जाने का कितना लगेगा?", roman: "Vahaan jaane ka kitna lagega?" },
      { english: "Where is the toilet?", hindi: "शौचालय कहाँ है?", roman: "Shauchalay kahaan hai?" },
      { english: "Is there a way without steps?", hindi: "क्या बिना सीढ़ियों वाला रास्ता है?", roman: "Kya bina seedhiyon vaala raasta hai?" },
      { english: "Which platform does the train leave from?", hindi: "ट्रेन किस प्लेटफ़ॉर्म से जाएगी?", roman: "Train kis platform se jaayegi?" },
    ],
  },
  {
    topic: "help",
    phrases: [
      { english: "Please help me.", hindi: "कृपया मेरी मदद कीजिए।", roman: "Kripya meri madad keejiye." },
      { english: "I am lost.", hindi: "मैं रास्ता भटक गया हूँ।", roman: "Main raasta bhatak gaya hoon." },
      { english: "Please call the police.", hindi: "कृपया पुलिस को बुलाइए।", roman: "Kripya police ko bulaiye." },
      { english: "Please speak slowly.", hindi: "कृपया धीरे बोलिए।", roman: "Kripya dheere boliye." },
    ],
  },
];
