import { evaluateSchemeEligibility } from "./eligibility.js";
import { schemes as defaultSchemes } from "./data/schemes.js";
import { localizeScheme, translate } from "./localization.js";

const aliasesByScheme = {
  health: ["pm jay", "pmjay", "ayushman", "आयुष्मान", "ಆಯುಷ್ಮಾನ್"],
  housing: ["pmay", "pm awas", "आवास योजना", "ವಸತಿ ಯೋಜನೆ"],
  farmers: ["pm kisan", "pmkisan", "kisan samman", "किसान सम्मान", "ಕಿಸಾನ್ ಸಮ್ಮಾನ್"],
  education: ["national scholarship portal", "scholarships portal", "छात्रवृत्ति पोर्टल", "ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್"],
  "women-child": ["pmmvy", "matru vandana", "मातृ वंदना", "ಮಾತೃ ವಂದನಾ"],
  employment: ["mgnrega", "nrega", "मनरेगा", "ನರೇಗಾ"],
  pension: ["ignoaps", "old age pension", "वृद्धावस्था पेंशन", "ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿ"],
  financial: ["svanidhi", "street vendor", "रेहड़ी", "फेरीवाला", "ಬೀದಿ ವ್ಯಾಪಾರಿ"],
};

export const chatSuggestedQuestions = [
  "What is Jan Sahayak?",
  "What can this app help me with?",
  "I'm a farmer earning ₹1 lakh a year. Which schemes should I check?",
  "Are there scholarships for engineering students?",
  "What benefits can a widow receive?",
  "What documents do I need for PM-KISAN?",
];

const normalize = (value) =>
  value.toLocaleLowerCase().replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/g, " ").trim();

const containsAny = (text, phrases) =>
  phrases.some((phrase) => text.includes(normalize(phrase)));

export function isPreloadedChatQuestion(question) {
  const normalizedQuestion = normalize(question);
  return chatSuggestedQuestions.some((prompt) => normalize(prompt) === normalizedQuestion);
}

function getProjectIntent(question) {
  const intents = [
    {
      id: "technology",
      phrases: ["tech stack", "technology stack", "what technology", "built with", "which technologies", "किस तकनीक", "कौन सी तकनीक", "किन तकनीकों से बना", "ಯಾವ ತಂತ್ರಜ್ಞಾನ", "ಯಾವ ತಂತ್ರಜ್ಞಾನದಿಂದ ನಿರ್ಮಿಸಲಾಗಿದೆ"],
    },
    {
      id: "trust",
      phrases: ["is this official", "official government", "government app", "government website", "live government database", "confirm eligibility", "guarantee eligibility", "submit an application", "क्या यह सरकारी", "क्या यह आधिकारिक सरकारी सेवा", "सरकारी ऐप", "ಸರ್ಕಾರಿ ಆ್ಯಪ್", "ಅಧಿಕೃತವೇ", "ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಸೇವೆಯೇ"],
    },
    {
      id: "privacy",
      phrases: ["what data is stored", "what information is saved", "does this app save my data", "is my data saved", "is my welfare profile saved", "privacy", "ನನ್ನ ಮಾಹಿತಿ ಉಳಿಸುತ್ತದೆಯೇ", "ನನ್ನ ಪ್ರೊಫೈಲ್ ಉಳಿಸಲಾಗುತ್ತದೆಯೇ", "क्या मेरा डेटा सेव", "मेरी जानकारी सहेजी", "गोपनीयता"],
    },
    {
      id: "account",
      phrases: ["create an account", "create account", "how do i sign up", "how to sign up", "how do i register", "account creation", "ಖಾತೆ ರಚಿಸುವುದು", "ಖಾತೆ ಹೇಗೆ ರಚಿಸಬೇಕು", "खाता कैसे बनाएँ", "पंजीकरण कैसे"],
    },
    {
      id: "features",
      phrases: ["what can this app do", "what can this app help", "what can you do", "what features", "what schemes does this app cover", "which scheme categories", "what categories are covered", "what support areas", "ಈ ಆ್ಯಪ್ ಏನು ಮಾಡುತ್ತದೆ", "ಈ ಆ್ಯಪ್ ನನಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ", "यह ऐप क्या कर सकता है", "यह ऐप मेरी किस तरह मदद कर सकता है", "कौन सी योजनाएँ शामिल"],
    },
    {
      id: "overview",
      phrases: ["what is jan sahayak", "tell me about jan sahayak", "about jan sahayak", "what is this app", "what is this project", "about this project", "about the project", "tell me about the project", "tell me about project", "details about this project", "project details", "project information", "project overview", "purpose of jan sahayak", "what does this app do", "what does jan sahayak do", "tell me about this app", "ಈ ಅಪ್ಲಿಕೇಶನ್ ಬಗ್ಗೆ", "ಈ ಯೋಜನೆಯ ಬಗ್ಗೆ", "ಜನ ಸಹಾಯಕ ಎಂದರೇನು", "ಜನ ಸಹಾಯಕದ ಬಗ್ಗೆ", "जन सहायक क्या है", "इस ऐप के बारे में", "यह परियोजना क्या है"],
    },
  ];
  return intents.find(({ phrases }) => containsAny(question, phrases))?.id ?? null;
}

function answerProjectQuestion(intent, language, catalog, t) {
  if (intent === "technology") {
    return {
      text: t("The frontend uses React and Vite, the API uses Node.js and Express, and MongoDB Atlas handles account authentication."),
      schemeIds: [],
    };
  }

  if (intent === "trust") {
    return {
      text: t("Jan Sahayak is an informational prototype, not an official government service. It does not make official eligibility decisions or submit applications. Its scheme records are not connected to a live verified government database; confirm current rules with the official department."),
      schemeIds: [],
    };
  }

  if (intent === "account") {
    return {
      text: t("When account services are configured, create an account with your name, email, and password, then verify your email with the six-digit code. Welfare profile details stay in the current page session."),
      schemeIds: [],
    };
  }

  if (intent === "privacy") {
    return {
      text: t("Your account stores your name and email. Welfare profile details stay in the current page session and are not saved to your account."),
      schemeIds: [],
    };
  }

  if (intent === "features") {
    const categories = [...new Set(
      catalog.map((scheme) => localizeScheme(scheme, language).category).filter(Boolean),
    )];
    const catalogAreas = categories.length
      ? `\n\n${t("The current catalog covers")}: ${categories.join(", ")}.`
      : "";
    return {
      text: `${t("The assistant explains scheme benefits, indicative eligibility, documents, deadlines, contacts, and application guidance. You can also browse categories, search for nearby service centres, and save schemes.")}${catalogAreas}`,
      schemeIds: [],
    };
  }

  return {
    text: t("Jan Sahayak is a welfare-scheme discovery assistant. It helps people explore scheme information and find guidance on where to verify current application requirements."),
    schemeIds: [],
  };
}

function findMentionedScheme(question, language, currentSchemeId, catalog) {
  const normalizedQuestion = normalize(question);
  const match = catalog.find((scheme) => {
    const localizedName = localizeScheme(scheme, language).name;
    const terms = [
      scheme.name,
      localizedName,
      scheme.id.replaceAll("-", " "),
      ...(aliasesByScheme[scheme.id] ?? []),
    ];
    return terms.some((term) => normalizedQuestion.includes(normalize(term)));
  });
  if (match) return match.id;

  const refersToCurrentScheme = containsAny(normalizedQuestion, [
    "this scheme",
    "that scheme",
    "this one",
    "that one",
    "its benefits",
    "its documents",
    "its deadline",
    "इस योजना",
    "उस योजना",
    "इसके दस्तावेज",
    "ಈ ಯೋಜನೆ",
    "ಆ ಯೋಜನೆ",
    "ಇದರ ದಾಖಲೆ",
  ]);
  return refersToCurrentScheme ? currentSchemeId : null;
}

function getTopicSchemeId(question) {
  const topics = [
    {
      id: "farmers",
      phrases: ["farmer", "farmers", "farming", "किसान", "खेती", "ರೈತ", "ಕೃಷಿ"],
    },
    {
      id: "education",
      phrases: ["scholarship", "engineering student", "engineering", "student", "छात्रवृत्ति", "इंजीनियरिंग", "विद्यार्थी", "ವಿದ್ಯಾರ್ಥಿವೇತನ", "ಇಂಜಿನಿಯರಿಂಗ್", "ವಿದ್ಯಾರ್ಥಿ"],
    },
    {
      id: "health",
      phrases: ["hospital", "healthcare", "medical treatment", "अस्पताल", "इलाज", "ಆಸ್ಪತ್ರೆ", "ಚಿಕಿತ್ಸೆ"],
    },
    {
      id: "housing",
      phrases: ["housing", "house", "home", "आवास", "घर", "ವಸತಿ", "ಮನೆ"],
    },
    {
      id: "employment",
      phrases: ["rural work", "job card", "employment", "रोज़गार", "काम", "मनरेगा", "ಉದ್ಯೋಗ", "ಕೆಲಸ", "ನರೇಗಾ"],
    },
    {
      id: "pension",
      phrases: ["pension", "old age", "बुज़ुर्ग", "पेंशन", "ವೃದ್ಧಾಪ್ಯ", "ಪಿಂಚಣಿ"],
    },
    {
      id: "financial",
      phrases: ["street vendor", "small business loan", "रेहड़ी", "फेरीवाला", "ಬೀದಿ ವ್ಯಾಪಾರಿ"],
    },
    {
      id: "women-child",
      phrases: ["maternity", "pregnant", "pregnancy", "गर्भवती", "मातृत्व", "ಗರ್ಭಿಣಿ", "ಮಾತೃತ್ವ"],
    },
  ];
  return topics.find(({ phrases }) => containsAny(question, phrases))?.id ?? null;
}

function getIntent(question) {
  const isDocumentQuestion = containsAny(question, [
    "document",
    "paperwork",
    "दस्तावेज",
    "कागज़",
    "कागज",
    "दस्तावेज़",
    "ದಾಖಲೆ",
    "ಪತ್ರ",
  ]);
  if (isDocumentQuestion) return "documents";

  if (containsAny(question, ["deadline", "last date", "अंतिम तारीख", "आखिरी तारीख", "ಕೊನೆಯ ದಿನಾಂಕ", "ಕೊನೆಯ ದಿನ"])) {
    return "deadline";
  }
  if (containsAny(question, ["contact", "helpline", "phone", "office", "संपर्क", "कार्यालय", "फोन", "ಕಚೇರಿ", "ಸಂಪರ್ಕ"])) {
    return "contact";
  }
  if (containsAny(question, ["how do i apply", "how to apply", "application process", "apply online", "steps to apply", "कैसे आवेदन", "आवेदन कैसे", "ಅರ್ಜಿ ಹೇಗೆ", "ಹೇಗೆ ಅರ್ಜಿ"])) {
    return "application";
  }
  if (containsAny(question, ["benefit", "benefits", "what do i get", "लाभ", "फायदा", "सहायता", "ನೆರವು", "ಪ್ರಯೋಜನ", "ಸಿಗುತ್ತದೆ"])) {
    return "benefits";
  }
  if (containsAny(question, ["eligible", "eligibility", "qualify", "can i apply", "पात्र", "पात्रता", "योग्य", "ಅರ್ಹ", "ಅರ್ಹತೆ"])) {
    return "eligibility";
  }
  return "overview";
}

function getProfileOccupation(schemeId) {
  if (schemeId === "farmers") return "Farmer";
  if (schemeId === "education") return "Student";
  if (schemeId === "employment") return "Looking for work";
  if (schemeId === "financial") return "Self-employed";
  return "";
}

export function answerSchemeQuestion(
  question,
  language = "en",
  currentSchemeId = null,
  catalog = defaultSchemes,
) {
  const t = (text) => translate(text, language);
  const normalizedQuestion = normalize(question);
  const isWidowQuestion = containsAny(normalizedQuestion, ["widow", "widows", "विधवा", "विधवाओं", "ವಿಧವೆ", "ವಿಧವೆಯ"]);
  const isScholarshipQuestion = containsAny(normalizedQuestion, [
    "scholarship",
    "scholarships",
    "छात्रवृत्ति",
    "छात्रवृत्तियाँ",
    "ವಿದ್ಯಾರ್ಥಿವೇತನ",
  ]);

  if (isWidowQuestion) {
    return {
      text: t("The scheme records do not include a confirmed widow-specific scheme. The old-age pension listed here has separate age and state rules; widow status alone does not establish eligibility. Contact your state or local social-welfare office for current widow support."),
      schemeIds: [],
    };
  }

  const mentionedSchemeId = findMentionedScheme(question, language, currentSchemeId, catalog);
  const projectIntent = getProjectIntent(normalizedQuestion);
  if (projectIntent && !mentionedSchemeId) {
    return answerProjectQuestion(projectIntent, language, catalog, t);
  }

  const suggestedTopicId = getTopicSchemeId(question);
  const topicSchemeId = catalog.some((scheme) => scheme.id === suggestedTopicId)
    ? suggestedTopicId
    : null;
  if (!mentionedSchemeId && isScholarshipQuestion) {
    const scholarshipRecord = catalog.find((scheme) => scheme.id === "education");
    if (!scholarshipRecord) {
      return {
        text: t("I don't have a scholarship listing in the current scheme catalog. Check the official National Scholarship Portal for current programmes."),
        schemeIds: [],
      };
    }
    const scholarship = localizeScheme(scholarshipRecord, language);
    return {
      text: `${t("I found a scholarship listing portal, not one single scholarship. Search its current list for engineering, then check that scholarship's course, institution, income and other rules.")}\n\n${t("I can't confirm eligibility from a chat message. The scheme authority checks the current rules and your full application.")}`,
      schemeIds: [scholarship.id],
    };
  }

  const schemeId = mentionedSchemeId ?? topicSchemeId;
  if (!schemeId) {
    return {
      text: t("I don't have enough details to suggest a scheme. Tell me your broad support need or situation, such as farming, study, health, housing, work, or pension."),
      schemeIds: [],
    };
  }

  const schemeRecord = catalog.find((scheme) => scheme.id === schemeId);
  const scheme = localizeScheme(schemeRecord, language);
  const intent = getIntent(normalizedQuestion);

  if (intent === "documents") {
    const documentList = scheme.requiredDocuments
      .map((document) => `- ${document.name}: ${document.whereToGet}`)
      .join("\n");
    return {
      text: `${scheme.name}\n${t("The scheme record suggests these documents to check:")}\n${documentList}\n\n${t("This document list is indicative. Confirm the exact list with the official scheme before collecting or submitting documents.")}`,
      schemeIds: [scheme.id],
    };
  }

  if (intent === "deadline") {
    return {
      text: `${scheme.name}: ${scheme.applicationDeadline}\n\n${t("Deadlines can change; confirm the latest date with the official department.")}`,
      schemeIds: [scheme.id],
    };
  }

  if (intent === "contact") {
    return {
      text: `${scheme.name}: ${scheme.contact}`,
      schemeIds: [scheme.id],
    };
  }

  if (intent === "application") {
    return {
      text: `${scheme.name}\n${t("Apply online")}: ${scheme.applicationGuidance.online}\n\n${t("Apply offline / in person")}: ${scheme.applicationGuidance.offline}\n\n${t("After you submit")}: ${scheme.applicationGuidance.afterSubmission}`,
      schemeIds: [scheme.id],
    };
  }

  if (intent === "eligibility") {
    const occupation = getProfileOccupation(scheme.id);
    const result = evaluateSchemeEligibility(scheme.id, occupation ? { occupation } : {});
    const reasons = result.relevanceReasons.map((reason) => t(reason)).join("\n");
    return {
      text: `${scheme.simpleExplanation}\n\n${scheme.eligibilityCriteria}\n\n${reasons}\n\n${t("I can't confirm eligibility from a chat message. The scheme authority checks the current rules and your full application.")}`,
      schemeIds: [scheme.id],
    };
  }

  if (intent === "benefits") {
    return {
      text: `${scheme.simpleExplanation}\n\n${t("Benefits provided")}: ${scheme.benefits}\n\n${t("I can't confirm eligibility from a chat message. The scheme authority checks the current rules and your full application.")}`,
      schemeIds: [scheme.id],
    };
  }

  if (topicSchemeId && !mentionedSchemeId) {
    const occupation = getProfileOccupation(scheme.id);
    const result = evaluateSchemeEligibility(scheme.id, occupation ? { occupation } : {});
    const reasons = result.relevanceReasons.map((reason) => t(reason)).join("\n");
    return {
      text: `${t("Your details point to a scheme worth checking, but they do not prove eligibility.")}\n\n${scheme.simpleExplanation}\n\n${reasons}\n\n${t("I can't confirm eligibility from a chat message. The scheme authority checks the current rules and your full application.")}`,
      schemeIds: [scheme.id],
    };
  }

  return {
    text: `${scheme.simpleExplanation}\n\n${t("Benefits provided")}: ${scheme.benefits}\n\n${t("Name a scheme or ask about its benefits, documents, deadline, contact, or application process.")}`,
    schemeIds: [scheme.id],
  };
}
