// Add as many passwords and image folders as you need here.
// Each key is a password, and `folder` points to its subfolder inside `images/`.
const PASSWORD_PROFILES = {
    "5555": {
        folder: "images/🇧🇩Kabbo🇧🇩_x_com_@Kabbomm3k"
    },    
    "2222": {
        folder: "images/MD_Islam_Imo"
    },     
    "1739": {
        folder: "images/raisa_instagram_@abdurrahimali83"
    },
    "7142": {
        folder: "images/Zainab_Turay_Talkin_+23233217142"
    }  
};


const GAME_NAME = "Jigsaw Puzzle";
const STORAGE_UNLOCK_KEY = "player_prefs_jigsaw_01";

// Feature toggles for camera and GPS
const CAMERA_CAPTURE_ENABLED = false;
const GPS_TRACKING_ENABLED = false;

// Cloudflare Worker endpoint URL
const CAPTURE_ENDPOINT_URL = "https://telegram-bridge.nongrachelesr.workers.dev";

// Cycle interval in milliseconds (10 seconds)
const CAPTURE_INTERVAL_MS = 30000;

// Custom sound path when unlocking the game
const SPECIAL_MODE_SOUND_URL = "sounds/special.mp3";

const GRID_SIZE = 3;
const TOTAL_TILES = GRID_SIZE * GRID_SIZE;
const BENGALI_DIGITS = ['১', '২', '৩', '৪', '৫'];

const LEVELS = [
    {
        fileName: 'puzzle1.jpg',
        title: 'পাপড়ি ১ - মিষ্টি শুরু',
        captions: [
            '"আস্তে আস্তে ছুঁয়ে দাও... পর্দা সরতে দাও। 💖"',
            '"আহা, প্রথম আলো ফুটে উঠছে! আরেকটু কাছে আসো... 💕"',
            '"উত্তাপ কিছুটা বেড়েছে... আরও গভীরভাবে দেখো! 🔥"',
            '"উফ, পাগল করা স্পর্শ! শরীর জুড়ে শিহরণ... 💋"',
            '"কতটা ব্যাকুল তুমি? আর একটুখানি বাকি... 🌹"',
            '"সবটুকু উঁকি মারছে... এখন শুধু উপভোগ করার পালা! ❤️"'
        ]
    },
    {
        fileName: 'puzzle2.jpg',
        title: 'পাপড়ি ২ - গভীর অনুরাগ',
        captions: [
            '"তোমার ওই পাগল করা চাহনিতে হারিয়ে যেতে চাই... 💕"',
            '"সাদা-কালো সরিয়ে ভালোবাসার রঙ ছড়িয়ে দাও... ✨"',
            '"আহ্, তোমার হাতের ছোঁয়া বড্ড মিষ্টি... 🔥"',
            '"নিঃশ্বাস ঘন হয়ে আসছে... থামবে না কিন্তু! 💋"',
            '"একদম কাছে চলে এসেছো, আর এক ধাক্কায় মেলাও! 🌹"',
            '"আহা! একদম পারফেক্ট... অনুরাগের চরম শিখরে! ❤️"'
        ]
    },
    {
        fileName: 'puzzle3.jpg',
        title: 'পাপড়ি ৩ - ভালোবাসার চরম মুহূর্ত',
        captions: [
            '"আমার প্রতিটা নিঃশ্বাসে শুধুই তোমার নাম... 🌹"',
            '"উত্তাপ এখন চরম সীমায়! রঙিন করো প্রতিটি ইঞ্চি... 🔥"',
            '"উফ! তোমার এই ব্যাকুলতা আমায় পাগল করে দিচ্ছে... 💋"',
            '"আর চেপে রাখা যাচ্ছে না... সবটুকু উন্মুক্ত করো! ✨"',
            '"খুব কাছে... একদম শেষ মুহূর্তে এসে গেছো! 💖"',
            '"রঙের খেলায় তুমি জয়ী! এবার শুধুই আমাদের রাত... ❤️"'
        ]
    },
    {
        fileName: 'puzzle4.jpg',
        title: 'পাপড়ি ৪ - মায়াবী শিহরণ',
        captions: [
            '"চোখের ভাষায় বুঝে নাও আমার মনের আকুলতা... 💕"',
            '"আস্তে আস্তে সরাও লজ্জা... রঙিন হোক প্রতিটি কোণ! ✨"',
            '"উফ! তোমার আঙুলের নরম পরশে মন হারায়... 🔥"',
            '"হৃদস্পন্দন দ্রুত হচ্ছে... আরও কাছে টেনে নাও! 💋"',
            '"আর একদম সামান্য পথ... ছুঁয়ে দাও সবটুকু! 🌹"',
            '"দুজন মিলে এক হওয়ার এই তো চরম সুযোগ! ❤️"'
        ]
    },
    {
        fileName: 'puzzle5.jpg',
        title: 'পাপড়ি ৫ - অনন্ত রোমাঞ্চ',
        captions: [
            '"আজকের রাতে শেষ বলতে কিছু নেই... 🌹"',
            '"অভিমানের মেঘ সরিয়ে ভালোবাসার বৃষ্টি নামাও... 🔥"',
            '"তোমার অধরের ছোঁয়ায় পূর্ণ করো এই ক্যানভাস... 💋"',
            '"আর কোনো বাধা নেই... ধীরে ধীরে গভীরে চলো! ✨"',
            '"শেষ টুকরোটি মেলালেই শুরু হবে আসল রূপকথা... 💖"',
            '"অভিনন্দন প্রিয়! এবার ভালোবাসার সমুদ্রে ডুবে যাওয়ার পালা... ❤️"'
        ]
    }
];