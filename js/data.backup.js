/* =====================================================================
   SUPERLIGHT wrld — DATA
   ---------------------------------------------------------------------
   Dito mo i-edit LAHAT ng content ng site. Hindi mo na kailangan
   galawin ang main.js / style.css.

   Pictures / music / video:
     - Ilagay sa  assets/  folder
       (hal. assets/crew/manok.jpg, assets/music/manok.mp3, assets/bg/manok.mp4)
     - Tapos ilagay ang path sa field.
     - Kapag walang laman (""), gagawa ang site ng auto-generated art.
   ===================================================================== */

window.TW = {
  since: 2024,

  // Discord invite link ng server ninyo
  discord: "https://discord.gg/wz6qQbGGq",

  // Mga linyang tina-type sa home page (umiikot)
  taglines: [
    "lugar ng mga bisaya.",
    "mga babaero lang ang pwede.",
    "pamilyang magulo — walang rules.",
    "superlight."
  ],


  homeServer: {
    name: "SUPERLIGHT",
    desc: "i am death, and i come to all, in the end.",
    tag: "wrld",
    members: "",                  // hal. 172
    icon: "assets/icon-192.png",
    color: "#ffffff",
    invite: "https://discord.gg/wz6qQbGGq"   // kapag blank, gagamitin ang "discord" link sa taas
  },

  // Iba pang server na lalabas sa "MGA SERVER" card ng lahat (kasunod ng homeServer)
  // icon: kapag blank, gagawa ng letter icon; pwede ring "assets/servers/demons.png"
  otherServers: [
    {
      name: "Enwy.xyz",
      desc: "discord server",
      tag: "enwy.xyz",
      members: "",
      icon: "assets/servers/demons-icon.jpg",   // buong logo: assets/servers/demons.png
      color: "#002fff",
      invite: "https://discord.gg/3mStfFGqd"
    }
  ],

  /* ---------------- CREW ----------------
     Bawat member may sariling 3D background sa profile nila.
     Pumili gamit ang  scene: "..."  — bloodmoon · abyss · ember · cathedral · aurora · clouds · rain
     Gusto ng ibang kulay?  accent: "#ff1f3d"  (kahit anong hex).
     Sariling larawan bilang 3D background?
       scene: "ukit"   → lumang papel / drawing na nakalutang (pang-portrait)
       scene: "banner" → buong-screen na banner na may 3D lalim (pang-landscape)
       scene: "korona" → madilim na larawan (itim ang likod): lumalabas ang maliwanag, may sinag ng liwanag
       scene: "anino"  → logo / larawang itim ang likod, may kulay: gumagalaw ang usok, kumikinang ang pula
       scene: "langit" → larawang itim ang likod, nakatingala: liwanag mula sa itaas, bumabagsak na talulot ng rosas
       scene: "silweta" → itim na silweta sa maliwanag na likod: kumikinang na bintana, sinag sa pagitan nila
       scene: "anghel" → drawing sa itim na marmol (gaya ng kay Manok): liwanag mula sa itaas, pulang korona at swoosh na tumitibok, tumutulong dugo, balahibo
       scene: "tinta"  → drawing na tinta na hiniwalay sa papel (gaya ng kay Mishi): kailangan ng espesyal na file, hindi basta larawan
       scene: "sumpa"  → madilim na mukha na may mga marka (gawa para sa larawan ni Pakyaw): nag-aapoy ang marka, may mga hiwa at apoy
       scene: "spades" → itim na wordmark sa puting likod (gaya ng SP♠DES): chrome na letra, ang avatar ang pumapalit sa ♠
       scene: "video"  → sariling MP4 bilang 3D panel:  bg: "assets/bg/pangalan.mp4"  (walang tunog, paulit-ulit)
       art: "assets/crew/pangalan-bg.jpg"
       (para gumana kahit binubuksan mula sa folder, idagdag din ito sa js/art.js)
     Kapag wala, automatic na iba-iba ang scene ng bawat isa. */
  members: [
    {
      name: "ENWY", handle: "Enwy/10kbps", badge: "FOUNDER",
      avatar: "assets/crew/enwy.jpg",     // profile pic mo — ilagay ang file dito
      scene: "korona",  
      accent: "#ffffff",                 // puting wordmark sa itim na likod
      art: "assets/crew/enwy-bg.jpg",
      discordId: "1304329564670922765",                       // Discord User ID mo (numbers lang) → live status, Spotify, game
                                           // kailangan naka-join ka sa Lanyard Discord server (github.com/Phineas/lanyard)
      role: "founder — ang developer na delulu.",
      bio: ["Masarap mabuhay kapag maraming babae!"],
      // ilagay ang mp3 sa assets/music/manok.mp3
      music: { title: "enwy.xyz", artist: "", src: "assets/music/enwy.mp3" }
    },
    {
      name: "PETER",
      avatar: "assets/crew/jerwin.jpg",
      scene: "korona",                     // madilim na portrait: liwanag ang lalim, may sinag at alikabok
      art: "assets/crew/enwy-back.jpg",
      discordId: "905841112915279873",
      music: { title: "Do Re Mi", artist: "blackbear", src: "assets/music/jerwin.mp3" }
    },
    {
      name: "JHAK",
      avatar: "assets/crew/jhak.jpg",
      scene: "banner",                     // sariling banner bilang 3D background
      art: "assets/crew/jhak-bg.jpg",
      discordId: "1407467075798306967",
      bio: ["Subo moto!"],
      music: { title: "Iceman x What Did I Miss", artist: "Drake", src: "assets/music/jhak.mp3" }
    },
    {
      name: "SEVI", avatar: "assets/crew/sevi.jpg", bio: ["Do for yourself. Fuck everybody else."],
      scene: "langit", art: "assets/crew/sevi-bg.jpg",   // larawan sa dilim, nakatingala sa liwanag
      discordId: "855390015940984853",
      music: { title: "kanta ni sevi", artist: "", src: "assets/music/sevi.mp3" },  // palitan ang title/artist
      socials: { discord: "https://discord.com/users/855390015940984853" }
    },
    {
      name: "KISSES", avatar: "assets/crew/kisses.jpg", bio: ["Be careful. The devil has a pretty face."],
      discordId: "898929979230941236",
      scene: "silweta", art: "assets/crew/kisses-bg.jpg",   // mga silweta sa maliwanag na bintana
      accent: "#a44bff",                   // purple
      music: { title: "kanta ni kisses", artist: "", src: "assets/music/kisses.mp3" },  // palitan ang title/artist
      socials: { discord: "https://discord.com/users/898929979230941236" }
    },
    {
      name: "KAIZOU", avatar: "assets/crew/kaizou.jpg", scene: "spades", art: "assets/crew/kaizou-bg.png",
      bio: ["Smoking blunts in the back seat.", "Shhh..."],
      discordId: "840973126266781738",
      music: { title: "Laugh Now Cry Later", artist: "Drake ft. Lil Durk", src: "assets/music/kaizou.mp3" },
      socials: {
        youtube: "https://www.youtube.com/@xyz.kaizou",
        facebook: "https://www.facebook.com/profile.php?id=100089660842984",
        discord: "https://discord.com/users/840973126266781738"
      }
    },
    {
      name: "KAPKEYK",
      avatar: "assets/crew/kapkeyk.jpg",
      scene: "korona",                     // madilim na dagat: lumalabas ang puting alon, may sinag ng liwanag
      art: "assets/crew/kapkeyk-bg.jpg",
      discordId: "1447307871321854104",
      music: { title: "That Part", artist: "Lauren Spencer Smith", src: "assets/music/kapkeyk.mp3" }
    },
    {
      name: "KLOUD",
      avatar: "assets/crew/kloud.jpg",
      scene: "clouds",                     // dagat ng ulap sa ilalim ng buwan
      discordId: "1182595395436683326",
      bio: ["“Different hustles, different goals, one brotherhood. Loyalty never changes.”"],
      music: { title: "National Treasure", artist: "Drake", src: "assets/music/kloud.mp3" }
    },
    {
      name: "YUAN",
      avatar: "assets/crew/yuan.jpg",
      discordId: "526442256455172116",
      extraServers: [                      // dagdag na server sa "MGA SERVER" card niya lang
        { name: "cuervs.pub", desc: "discord server", tag: "cuervs", members: "", icon: "", color: "#1b1b24", invite: "https://discord.gg/9ddFMzZtc" }
      ],
      scene: "video",                     // sariling video bilang 3D background
      bg: "assets/bg/yuan.mp4",
      bio: ["no risk, no story"],
      bgClip: 19,                          // % na tinatanggal sa itaas at ibaba ng video (may mga label doon)
      music: { title: "Laugh Now Cry Later", artist: "Drake ft. Lil Durk", src: "assets/music/yuan.mp3" },
      socials: {
        spotify: "https://open.spotify.com/user/21tqgpjbhg2ju3qrm3nkepkga?si=eb77b4397ac4429b",
        youtube: "https://www.youtube.com/@Yuancrvs",
        tiktok: "https://www.tiktok.com/@yuan.cvs",
        discord: "https://discord.gg/BymMebhWM"
      }
    },
    {
      name: "JINWOO",
      avatar: "assets/crew/jinwoo.jpg",
      scene: "banner",                     // MADE4STREETS banner bilang 3D background
      art: "assets/crew/jinwoo-bg.jpg",
      discordId: "718683989401141310",
      extraServers: [                      // dagdag na server sa "MGA SERVER" card niya lang
        { name: "M4S", desc: "made4streets studio", tag: "m4s", members: "", icon: "assets/servers/m4s-icon.png", banner: "assets/crew/jinwoo-bg.jpg", color: "#b000b8", invite: "" }   // ilagay ang discord invite link sa invite
      ],
      music: { title: "Balewala", artist: "lonnie", src: "assets/music/jinwoo.mp3" }
    },
    { name: "AEZRA" },
    {
      name: "JAVIII",
      avatar: "assets/crew/javiii.jpg",
      scene: "korona",                     // nagdarasal sa dilim: lumalabas ang liwanag, may sinag mula sa itaas
      art: "assets/crew/javiii-bg.jpg",
      discordId: "1330251979171037327",
      music: { title: "Kapayapaan", artist: "Loonie feat. Donnalyn Bartolome & KV", src: "assets/music/javiii.mp3" }
    },
    {
      name: "SKY", handle: "Sky Dimatibag",
      avatar: "assets/crew/sky.jpg",
      scene: "ukit",                        // 3D na lumang ukit gamit ang sarili niyang art
      art: "assets/crew/sky-bg.jpg",
      discordId: "1065987111372726353",
      bio: ["The bond that links your true family is not one of blood, but of respect and joy in each other’s life."],
      // ilagay ang mp3 sa assets/music/sky.mp3
      music: { title: "Meditate", artist: "Mistah Lefty", src: "assets/music/sky.mp3" },
      socials: {
        youtube: "https://www.youtube.com/@SkyyyTVv",
        tiktok: "https://www.tiktok.com/@skyyytv",
        kick: "https://kick.com/skyyytv",
        discord: "https://discord.gg/BymMebhWM"
      }
    },
    {
      name: "PRXNCE",
      avatar: "assets/crew/prxnce.jpg",
      scene: "silweta",                    // itim na silweta sa maliwanag na likod
      art: "assets/crew/prxnce-bg.jpg",
      discordId: "914504297885102140",
      bio: ["life sucks, music heal"],
      music: { title: "kanta ni prxnce", artist: "", src: "assets/music/prxnce.mp3" }  // palitan ang title/artist
    },
    {
      name: "SEI",
      avatar: "assets/crew/sei.jpg",
      scene: "silweta",                    // puting likod na kumikinang, itim ang mga mata
      art: "assets/crew/sei-bg.jpg",
      accent: "#e8e8e8",                   // puti at itim
      discordId: "637166250388226058",
      bio: ["Shiver me timbers"],
      music: { title: "Painting Pictures", artist: "Superstar Pride", src: "assets/music/sei.mp3" },
      socials: {
        soundcloud: "https://soundcloud.com/seiasei",
        youtube: "https://www.youtube.com/@fourthyyfine",
        discord: "https://discord.com/users/637166250388226058"
      }
    },
    {
      name: "MISHI",
      avatar: "assets/crew/mishi.jpg",
      scene: "tinta",                      // drawing na tinta: pink / violet na araw na may puting liwanag, mga talulot, gumagalaw na buhok
      art: "assets/crew/mishi-bg.jpg",     // espesyal ang kulay ng file (pula = drawing, berde = papel, asul = logo): huwag palitan ng ordinaryong larawan
      discordId: "1390617848996565005",
      bio: ["thou shall not GAF"],
      // ilagay ang mp3 sa assets/music/mishi.mp3
      music: { title: "Clubhouse", artist: "Mac Miller", src: "assets/music/mishi.mp3" }
    },
    {
      name: "KELLY",
      avatar: "assets/crew/kelly.jpg",
      scene: "ukit",                       // black & white na litrato bilang 3D na papel na nakalutang
      art: "assets/crew/kelly-bg.jpg",
      artPos: [0.215, 0.02, 0.92],         // pwesto ng litrato (x, y, laki): nasa pagitan ng avatar at ng server card ang mukha
      accent: "#ffffff",                   // rosas
      bio: ["kay manok lungs"],
      music: { title: "Urong; Sulong", artist: "kiyo, Alisson Shore", src: "assets/music/kelly.mp3" }
    },
    {
      name: "PAKYAW",
      avatar: "assets/crew/pakyaw.jpg",
      scene: "sumpa",                      // nag-aapoy na marka, umiilaw na mata, mga hiwa, at apoy sa ibaba: may niluluto
      art: "assets/crew/pakyaw-bg.jpg",
      bio: ["Nawala dahil may niluluto"],
      music: { title: "Hanggang Kailan", artist: "Orange and Lemons", src: "assets/music/pakyaw.mp3" },
      socials: {
        kick: "https://kick.com/pakyaww",
        tiktok: "https://www.tiktok.com/@onlypakyaww"
      }
    },
    {
      "name": "XUA",
      "avatar": "assets/crew/xua-my8bw4yh.jpg",
      "discordId": "820663168447283230",
      "bio": [
        "XUA"
      ],
      "scene": "banner",
      "art": "assets/crew/xua-my8bw4yh-bg.jpg",
      "music": {
        "title": "sa",
        "artist": "",
        "src": "assets/music/xua-my8bw4yh.mp3"
      }
    },
    {
      "name": "SULASOK.TV",
      "avatar": "assets/crew/sulasok-tv-my8e3aig.jpg",
      "discordId": "1454430570212757640",
      "bio": [
        "ser"
      ],
      "scene": "banner",
      "art": "assets/crew/sulasok-tv-my8e3aig-bg.jpg",
      "music": {
        "title": "kloud",
        "artist": "",
        "src": "assets/music/sulasok-tv-my8e3aig.mp3"
      }
    }
  ],

  /* ---------------- GALLERY (3D ring) ---------------- */
  gallery: [
    { src: "assets/gallery/gallery-02.jpg", caption: "vc hanggang 4am" },
    { src: "assets/gallery/gallery-03.mp4", poster: "assets/gallery/gallery-03.jpg", caption: "core memory" },
    { src: "assets/gallery/gallery-04.mp4", poster: "assets/gallery/gallery-04.jpg", caption: "sino kumuha nito" },
    { src: "assets/gallery/gallery-05.jpg", focus: "28% 50%", caption: "late night run" },   // focus: aling bahagi ang makikita sa card
    { src: "", caption: "the wrld" },
    { src: "", caption: "solid 'to" },
    { src: "", caption: "di na mauulit" },
    { src: "", caption: "angkan pic" },
    { src: "", caption: "huling kuha" },
    { src: "", caption: "unang gabi" }
  ],

  /* ---------------- ANGKAN (3D network) ----------------
     Automatic na lalabas dito ang LAHAT ng crew members sa taas —
     ang FOUNDER sa gitna, ang iba umiikot sa paligid.
     Dito ka lang magdagdag kung may iba pang angkan na HINDI crew:
       "pangalan"
       o  { name: "pangalan", from: "MANOK", avatar: "assets/angkan/pic.jpg" }  → "anak ni MANOK"   */
  angkan: []
};
