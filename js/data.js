const BMK_DATA = {
  products: [
    {
      id: "p1",
      seller: "Aye Chan Moe",
      titleMy: "ရှမ်းကော်ဖီ လာပြီ! Fresh Shan coffee",
      titleEn: "Fresh Shan Coffee",
      price: 22000,
      category: "Food",
      city: "Yangon",
      emoji: "☕"
    },
    {
      id: "p2",
      seller: "Ko Zaw Htet",
      titleMy: "ရန်ကုန် ဖိနပ် အသစ်",
      titleEn: "Yangon Running Shoes",
      price: 45000,
      category: "Fashion",
      city: "Yangon",
      emoji: "👟"
    },
    {
      id: "p3",
      seller: "Mandalay Craft",
      titleMy: "မန္တလေး ကျွန်းစားပွဲ",
      titleEn: "Mandalay Teak Table",
      price: 280000,
      category: "Electronics",
      city: "Mandalay",
      emoji: "🪑"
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
