const DEMO_OTP = "1234";
const STORAGE_KEY = "bmk_users_v1";
const SESSION_KEY = "bmk_session_v1";

const i18n = {
  my: {
    subtitle: "မြန်မာ ဈေးကွက် · Buy first · Auctions next · MMK",
    loginIdLabel: "ဖုန်းနံပါတ် သို့မဟုတ် Gmail",
    loginPassLabel: "စကားဝှက် (Password)",
    loginBtn: "ဝင်ရောက်ရန်",
    forgot: "စကားဝှက် မေ့နေလား?",
    guest: "Guest အနေဖြင့် စမ်းကြည့်ရန်",
    openSignup: "အကောင့်အသစ်ဖွင့်ရန်",
    signupTitle: "အကောင့်အသစ်ဖွင့်ရန်",
    backLogin: "← Login သို့",
    signupNameLabel: "အမည်",
    signupContactLabel: "ဖုန်းနံပါတ် သို့မဟုတ် Gmail",
    signupOtpLabel: "OTP ကုဒ် (Prototype: 1234)",
    sendOtp: "OTP ပို့မည်",
    otpHint: "စမ်းသပ်ရန် OTP: 1234",
    signupPassLabel: "စကားဝှက်အသစ် (Password)",
    createBtn: "အကောင့်ဖွင့်မည်",
    show: "ပြရန်",
    hide: "ဝှက်ရန်"
  },
  en: {
    subtitle: "Burmese Social Market · Buy first · Auctions next · MMK",
    loginIdLabel: "Phone number or Gmail",
    loginPassLabel: "Password",
    loginBtn: "Log In",
    forgot: "Forgot password?",
    guest: "Continue as guest",
    openSignup: "Create new account",
    signupTitle: "Create Account",
    backLogin: "← Back to Login",
    signupNameLabel: "Full Name",
    signupContactLabel: "Phone number or Gmail",
    signupOtpLabel: "OTP Code (Prototype: 1234)",
    sendOtp: "Send OTP",
    otpHint: "Demo OTP: 1234",
    signupPassLabel: "New Password",
    createBtn: "Create Account",
    show: "Show",
    hide: "Hide"
  }
};

let currentLang = "my";
let sentOtpCode = null;

const $ = (id) => document.getElementById(id);

function showFeedback(message, isError = false) {
  const box = $("feedbackBox");
  box.textContent = message;
  box.classList.toggle("error", isError);
  box.classList.remove("hidden");
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

function applyLanguage(lang) {
  currentLang = lang;
  const t = i18n[lang];

  $("langMy").classList.toggle("active", lang === "my");
  $("langEn").classList.toggle("active", lang === "en");

  $("brandSubtitle").textContent = t.subtitle;
  $("loginIdLabel").textContent = t.loginIdLabel;
  $("loginPassLabel").textContent = t.loginPassLabel;
  $("loginBtn").textContent = t.loginBtn;
  $("forgotHintBtn").textContent = t.forgot;
  $("guestBtn").textContent = t.guest;
  $("openSignupBtn").textContent = t.openSignup;
  $("signupTitle").textContent = t.signupTitle;
  $("backToLoginBtn").textContent = t.backLogin;
  $("signupNameLabel").textContent = t.signupNameLabel;
  $("signupContactLabel").textContent = t.signupContactLabel;
  $("signupOtpLabel").textContent = t.signupOtpLabel;
  $("sendOtpBtn").textContent = t.sendOtp;
  $("otpStatus").textContent = t.otpHint;
  $("signupPassLabel").textContent = t.signupPassLabel;
  $("createAccountBtn").textContent = t.createBtn;

  document.querySelectorAll(".toggle-pass").forEach((btn) => {
    const input = $(btn.dataset.target);
    btn.textContent = input.type === "password" ? t.show : t.hide;
  });
}

function normalizeContact(value) {
  return value.trim().toLowerCase();
}

function isValidPhoneOrGmail(value) {
  const v = normalizeContact(value);
  const isGmail = /^[a-z0-9._%+-]+@gmail\.com$/.test(v);
  const isPhone = /^\+?[0-9]{7,15}$/.test(v.replace(/[\s-]/g, ""));
  return isGmail || isPhone;
}

// Language toggles
$("langMy").addEventListener("click", () => applyLanguage("my"));
$("langEn").addEventListener("click", () => applyLanguage("en"));

// View switching
$("openSignupBtn").addEventListener("click", () => {
  $("loginCard").classList.add("hidden");
  $("signupCard").classList.remove("hidden");
  $("feedbackBox").classList.add("hidden");
});

$("backToLoginBtn").addEventListener("click", () => {
  $("signupCard").classList.add("hidden");
  $("loginCard").classList.remove("hidden");
  $("feedbackBox").classList.add("hidden");
});

// Password show/hide
document.querySelectorAll(".toggle-pass").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = $(btn.dataset.target);
    const nextType = input.type === "password" ? "text" : "password";
    input.type = nextType;
    btn.textContent = nextType === "password" ? i18n[currentLang].show : i18n[currentLang].hide;
  });
});

// Demo OTP send
$("sendOtpBtn").addEventListener("click", () => {
  const contact = $("signupContact").value;
  if (!isValidPhoneOrGmail(contact)) {
    showFeedback("ဖုန်းနံပါတ် (သို့) @gmail.com လိပ်စာ မှန်ကန်စွာ ထည့်ပါ။", true);
    return;
  }
  sentOtpCode = DEMO_OTP;
  $("otpStatus").textContent = `Demo OTP ပို့ပြီးပါပြီ — ${DEMO_OTP} ကို ထည့်ပါ။`;
  showFeedback(`Demo OTP (${DEMO_OTP}) ကို ${contact.trim()} သို့ ပို့ထားပါသည်။`);
});

// Create account
$("signupForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("signupName").value.trim();
  const contact = normalizeContact($("signupContact").value);
  const otp = $("signupOtp").value.trim();
  const pass = $("signupPass").value;

  if (!name) {
    showFeedback("အမည် ထည့်ပေးပါ။", true);
    return;
  }
  if (!isValidPhoneOrGmail(contact)) {
    showFeedback("ဖုန်းနံပါတ် သို့မဟုတ် Gmail မှန်ကန်စွာ ထည့်ပါ။", true);
    return;
  }
  if (otp !== (sentOtpCode || DEMO_OTP)) {
    showFeedback("OTP မှားနေပါသည်။ Demo OTP: 1234 ကို စမ်းကြည့်ပါ။", true);
    return;
  }
  if (pass.length < 6) {
    showFeedback("စကားဝှက် အနည်းဆုံး ၆ လုံး ထည့်ပါ။", true);
    return;
  }

  const users = getUsers();
  if (users.some((u) => u.contact === contact)) {
    showFeedback("ဒီဖုန်းနံပါတ်/Gmail နဲ့ အကောင့်ရှိပြီးသား ဖြစ်နေပါတယ်။", true);
    return;
  }

  users.push({ name, contact, pass });
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ name, contact, mode: "member" }));

  showFeedback(`အကောင့်ဖွင့်ပြီးပါပြီ — ကြိုဆိုပါတယ် ${name} (BMK)`);
  $("signupForm").reset();
  $("signupCard").classList.add("hidden");
  $("loginCard").classList.remove("hidden");
  $("loginId").value = contact;
});

// Login
$("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = normalizeContact($("loginId").value);
  const pass = $("loginPass").value;

  if (!id || !pass) {
    showFeedback("ဖုန်းနံပါတ်/Gmail နဲ့ စကားဝှက် နှစ်ခုလုံး ထည့်ပါ။", true);
    return;
  }

  const users = getUsers();
  const matched = users.find((u) => u.contact === id && u.pass === pass);

  if (!matched) {
    showFeedback("အကောင့်မတွေ့ပါ။ အသစ်ဖွင့်လိုပါက 'အကောင့်အသစ်ဖွင့်ရန်' ကို နှိပ်ပါ။", true);
    return;
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify({ name: matched.name, contact: matched.contact, mode: "member" }));
  showFeedback(`ဝင်ရောက်ပြီးပါပြီ — ${matched.name} (BMK)`);
});

// Guest & forgot hints
$("guestBtn").addEventListener("click", () => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ name: "Guest", mode: "guest" }));
  showFeedback("Guest အနေဖြင့် ဝင်ထားပါပြီ (prototype mode)။");
});

$("forgotHintBtn").addEventListener("click", () => {
  showFeedback("Prototype အဆင့်ဖြစ်လို့ OTP reset flow ကို နောက်တစ်ဆင့် (Backend/Firebase) မှာ ထည့်ရပါမယ်။");
});

applyLanguage("my");
