const BMK_DATA = {
  sellers: {
    "Aye Chan Moe": {
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&q=80",
      bio: "ရှမ်းပြည်နယ်နဲ့ ရန်ကုန်ကြား လတ်ဆတ်တဲ့ စားသောက်ကုန်နဲ့ ကော်ဖီရောင်းချသူ။",
      city: "Yangon",
      rating: "4.9 ★",
      joined: "2024"
    },
    "Ko Zaw Htet": {
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
      bio: "ဖိနပ်နဲ့ အားကစားပစ္စည်း review & sale account။",
      city: "Yangon",
      rating: "4.8 ★",
      joined: "2024"
    },
    "Mandalay Craft": {
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80",
      bio: "မန္တလေး ကျွန်းသားပရိဘောဂ လက်မှုလုပ်ငန်း။",
      city: "Mandalay",
      rating: "4.9 ★",
      joined: "2023"
    }
  },
  posts: [
    {
      id: "p1",
      type: "photo",
      seller: "Aye Chan Moe",
      time: "2h",
      privacy: "Public",
      city: "Yangon",
      category: "Food",
      captionMy: "ရှမ်းကော်ဖီ လာပြီ! Fresh Shan coffee — အရသာကောင်းပြီး လတ်ဆတ်ပါတယ်။",
      captionEn: "Fresh Shan coffee just arrived! Rich aroma and locally roasted.",
      price: 22000,
      mediaUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
      mediaEmoji: "☕",
      reactions: { like: 18, love: 9, haha: 1, angry: 0 },
      comments: [
        {
          id: "c1",
          author: "Ko Zaw",
          time: "1h",
          text: "တစ်ထုပ် ဘယ်လောက်လဲ ညီမ?",
          reactions: { like: 2, love: 0, haha: 0, angry: 0 },
          replies: [
            {
              id: "r1",
              author: "Aye Chan Moe",
              time: "45m",
              text: "22,000 MMK ပါ အစ်ကို။",
              reactions: { like: 1, love: 1, haha: 0, angry: 0 }
            }
          ]
        }
      ],
      shares: 4
    },
    {
      id: "p2",
      type: "video",
      seller: "Ko Zaw Htet",
      time: "4h",
      privacy: "Public",
      city: "Yangon",
      category: "Fashion",
      captionMy: "ရန်ကုန် ဖိနပ် အသစ် — ပြေးရလွယ်ပြီး ခြေထောက်ပေါ့ပါးတဲ့ video review ကြည့်ပါ။",
      captionEn: "New Yangon running shoes — quick video demo of flexibility and comfort.",
      price: 45000,
      durationSec: 45,
      mediaUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      posterUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
      mediaEmoji: "👟",
      reactions: { like: 31, love: 7, haha: 4, angry: 0 },
      comments: [
        {
          id: "c2",
          author: "May Thida",
          time: "2h",
          text: "Size 39 ရှိသေးလား?",
          reactions: { like: 1, love: 0, haha: 0, angry: 0 },
          replies: []
        }
      ],
      shares: 11
    },
    {
      id: "p3",
      type: "photo",
      seller: "Mandalay Craft",
      time: "1d",
      privacy: "Public",
      city: "Mandalay",
      category: "Furniture",
      captionMy: "မန္တလေး ကျွန်းစားပွဲ — ခိုင်ခံ့တဲ့ ကျွန်းသားစစ်စစ်၊ ဧည့်ခန်းအတွက် အလွန်လှတယ်။",
      captionEn: "Mandalay solid teak table — durable craftsmanship for living rooms.",
      price: 280000,
      mediaUrl: "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=80",
      mediaEmoji: "🪑",
      reactions: { like: 14, love: 12, haha: 0, angry: 1 },
      comments: [],
      shares: 6
    }
  ],
  auction: {
    item: "Galaxy A15 · Individual",
    seller: "Kaung Khant",
    blindBoxTotal: 500000,
    highestBid: 35000,
    bids: [
      { user: "Ko Zaw", amount: 30000 },
      { user: "May Thida", amount: 35000 }
    ]
  },
  chats: [
    { sender: "Aye Chan Moe", text: "Delivery လုပ်မယ် — meet at Yangon?", me: false },
    { sender: "Me", text: "Table still available?", me: true }
  ],
  notifications: [
    { id: "n1", text: "Aye Chan Moe liked your post · 2m", unread: true },
    { id: "n2", text: "Your demo purchase is ready to confirm · 1h", unread: true }
  ]
};
