// مُولَّد تلقائيًا — لا تعدّل يدويًا. القيم لكل 100 جم من USDA FoodData Central (SR Legacy)،
// عبر مجموعة بيانات TempoLife (CC-BY-4.0) مع الاحتفاظ بالصفوف ذات المصدر usda_sr_legacy فقط.
// أوزان الحصص تقريبية للتسهيل؛ المستخدم يستطيع إدخال الجرامات مباشرة.
import type { Food } from './types'

export const USDA_FOODS: Food[] = [
{
"id": "usda-15075",
"ar": "صدر دجاج مشوي (بدون جلد)",
"en": "Chicken, breast, meat only, cooked, roasted",
"cat": "protein",
"kcal": 165.0,
"p": 31.0,
"c": 0.0,
"f": 3.6,
"fiber": 0.0,
"portions": [
{
"label": "قطعة متوسطة",
"g": 120
}
]
},
{
"id": "usda-17047",
"ar": "فخذ دجاج مشوي (بالجلد)",
"en": "Chicken, thigh, meat and skin, cooked, roasted",
"cat": "protein",
"kcal": 232.0,
"p": 23.3,
"c": 0.0,
"f": 14.7,
"fiber": 0.0,
"portions": [
{
"label": "فخذ",
"g": 110
}
]
},
{
"id": "usda-17456",
"ar": "لحم بقري مفروم 85% مطبوخ",
"en": "Beef, ground, 85% lean meat / 15% fat, crumbles, cooked",
"cat": "protein",
"kcal": 256.0,
"p": 27.7,
"c": 0.0,
"f": 15.3,
"fiber": 0.0,
"portions": []
},
{
"id": "usda-18584",
"ar": "سلمون مستزرع مطبوخ",
"en": "Fish, salmon, Atlantic, farmed, cooked",
"cat": "protein",
"kcal": 206.0,
"p": 22.1,
"c": 0.0,
"f": 12.4,
"fiber": 0.0,
"portions": [
{
"label": "شريحة",
"g": 150
}
]
},
{
"id": "usda-17131",
"ar": "تونة معلبة بالماء (مصفّاة)",
"en": "Fish, tuna, light, canned in water, drained solids",
"cat": "protein",
"kcal": 86.0,
"p": 19.4,
"c": 0.0,
"f": 1.0,
"fiber": 0.0,
"portions": [
{
"label": "علبة مصفّاة",
"g": 120
}
]
},
{
"id": "usda-18596",
"ar": "روبيان مطبوخ",
"en": "Crustaceans, shrimp, cooked",
"cat": "protein",
"kcal": 99.0,
"p": 24.0,
"c": 0.2,
"f": 0.3,
"fiber": 0.0,
"portions": []
},
{
"id": "usda-14951",
"ar": "بيض نيء",
"en": "Egg, whole, raw, fresh",
"cat": "protein",
"kcal": 143.0,
"p": 12.6,
"c": 0.7,
"f": 9.5,
"fiber": 0.0,
"portions": [
{
"label": "بيضة كبيرة",
"g": 50
}
]
},
{
"id": "usda-16931",
"ar": "بيض مسلوق",
"en": "Egg, whole, cooked, hard-boiled",
"cat": "protein",
"kcal": 155.0,
"p": 12.6,
"c": 1.1,
"f": 10.6,
"fiber": 0.0,
"portions": [
{
"label": "بيضة كبيرة",
"g": 50
}
]
},
{
"id": "usda-16684",
"ar": "بروتين واي آيزوليت (بودرة)",
"en": "Beverages, Whey protein powder isolate",
"cat": "protein",
"kcal": 359.0,
"p": 58.1,
"c": 29.1,
"f": 1.2,
"fiber": 0.0,
"portions": [
{
"label": "سكوب تقريبي",
"g": 30
}
]
},
{
"id": "usda-14929",
"ar": "حليب كامل الدسم",
"en": "Milk, whole, 3.25% milkfat, with added vitamin D",
"cat": "dairy",
"kcal": 61.0,
"p": 3.2,
"c": 4.8,
"f": 3.3,
"fiber": 0.0,
"portions": [
{
"label": "كوب",
"g": 244
}
]
},
{
"id": "usda-14933",
"ar": "حليب خالي الدسم",
"en": "Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)",
"cat": "dairy",
"kcal": 34.0,
"p": 3.4,
"c": 5.0,
"f": 0.1,
"fiber": 0.0,
"portions": [
{
"label": "كوب",
"g": 245
}
]
},
{
"id": "usda-14948",
"ar": "زبادي كامل الدسم",
"en": "Yogurt, plain, whole milk",
"cat": "dairy",
"kcal": 61.0,
"p": 3.5,
"c": 4.7,
"f": 3.3,
"fiber": 0.0,
"portions": [
{
"label": "علبة",
"g": 170
}
]
},
{
"id": "usda-14621",
"ar": "زبادي يوناني خالي الدسم",
"en": "Yogurt, Greek, plain, nonfat",
"cat": "dairy",
"kcal": 59.0,
"p": 10.2,
"c": 3.6,
"f": 0.4,
"fiber": 0.0,
"portions": [
{
"label": "علبة",
"g": 170
}
]
},
{
"id": "usda-14968",
"ar": "زبادي يوناني كامل الدسم",
"en": "Yogurt, Greek, plain, whole milk",
"cat": "dairy",
"kcal": 97.0,
"p": 9.0,
"c": 4.0,
"f": 5.0,
"fiber": 0.0,
"portions": [
{
"label": "علبة",
"g": 170
}
]
},
{
"id": "usda-16927",
"ar": "جبن فيتا",
"en": "Cheese, feta",
"cat": "dairy",
"kcal": 265.0,
"p": 14.2,
"c": 3.9,
"f": 21.5,
"fiber": 0.0,
"portions": []
},
{
"id": "usda-16921",
"ar": "جبن شيدر",
"en": "Cheese, cheddar",
"cat": "dairy",
"kcal": 403.0,
"p": 22.9,
"c": 3.4,
"f": 33.3,
"fiber": 0.0,
"portions": [
{
"label": "شريحة",
"g": 28
}
]
},
{
"id": "usda-14908",
"ar": "جبن موزاريلا قليل الرطوبة",
"en": "Cheese, mozzarella, low moisture, part-skim",
"cat": "dairy",
"kcal": 295.0,
"p": 23.8,
"c": 5.6,
"f": 19.8,
"fiber": 0.0,
"portions": []
},
{
"id": "usda-16925",
"ar": "جبن كريمي",
"en": "Cheese, cream",
"cat": "dairy",
"kcal": 350.0,
"p": 6.2,
"c": 5.5,
"f": 34.4,
"fiber": 0.0,
"portions": [
{
"label": "ملعقة كبيرة",
"g": 15
}
]
},
{
"id": "usda-15777",
"ar": "جبن قريش (كوتج)",
"en": "Cheese, cottage, creamed, large or small curd",
"cat": "dairy",
"kcal": 98.0,
"p": 11.1,
"c": 3.4,
"f": 4.3,
"fiber": 0.0,
"portions": []
},
{
"id": "usda-12706",
"ar": "أرز أبيض مطبوخ",
"en": "Rice, white, long-grain, cooked",
"cat": "grains",
"kcal": 130.0,
"p": 2.7,
"c": 28.2,
"f": 0.3,
"fiber": 0.4,
"portions": [
{
"label": "كوب",
"g": 158
}
]
},
{
"id": "usda-13484",
"ar": "أرز بني مطبوخ",
"en": "Rice, brown, long-grain, cooked",
"cat": "grains",
"kcal": 123.0,
"p": 2.7,
"c": 25.6,
"f": 1.0,
"fiber": 1.6,
"portions": [
{
"label": "كوب",
"g": 195
}
]
},
{
"id": "usda-12756",
"ar": "معكرونة مطبوخة",
"en": "Pasta, cooked, without added salt",
"cat": "grains",
"kcal": 158.0,
"p": 5.8,
"c": 30.9,
"f": 0.9,
"fiber": 1.8,
"portions": [
{
"label": "كوب",
"g": 140
}
]
},
{
"id": "usda-14014",
"ar": "برغل مطبوخ",
"en": "Bulgur, cooked",
"cat": "grains",
"kcal": 83.0,
"p": 3.1,
"c": 18.6,
"f": 0.2,
"fiber": 4.5,
"portions": [
{
"label": "كوب",
"g": 182
}
]
},
{
"id": "usda-12745",
"ar": "كينوا مطبوخة",
"en": "Quinoa, cooked",
"cat": "grains",
"kcal": 120.0,
"p": 4.4,
"c": 21.3,
"f": 1.9,
"fiber": 2.8,
"portions": [
{
"label": "كوب",
"g": 185
}
]
},
{
"id": "usda-13485",
"ar": "شوفان (جاف)",
"en": "Oats",
"cat": "grains",
"kcal": 389.0,
"p": 16.9,
"c": 66.3,
"f": 6.9,
"fiber": 10.6,
"portions": [
{
"label": "نصف كوب",
"g": 40
}
]
},
{
"id": "usda-17327",
"ar": "شوفان مطبوخ بالماء",
"en": "Cereals, oats, regular and quick, cooked with water, without salt",
"cat": "grains",
"kcal": 71.0,
"p": 2.5,
"c": 12.0,
"f": 1.5,
"fiber": 1.7,
"portions": [
{
"label": "كوب",
"g": 234
}
]
},
{
"id": "usda-18340",
"ar": "خبز أبيض (توست)",
"en": "Bread, white",
"cat": "grains",
"kcal": 266.0,
"p": 8.9,
"c": 49.4,
"f": 3.3,
"fiber": 2.7,
"portions": [
{
"label": "شريحة",
"g": 25
}
]
},
{
"id": "usda-16205",
"ar": "خبز قمح كامل",
"en": "Bread, whole-wheat",
"cat": "grains",
"kcal": 278.0,
"p": 8.4,
"c": 51.4,
"f": 5.4,
"fiber": 6.0,
"portions": [
{
"label": "شريحة",
"g": 32
}
]
},
{
"id": "usda-16331",
"ar": "خبز عربي (بيتا) أبيض",
"en": "Bread, pita, white",
"cat": "grains",
"kcal": 275.0,
"p": 9.1,
"c": 55.7,
"f": 1.2,
"fiber": 2.2,
"portions": [
{
"label": "رغيف متوسط",
"g": 60
}
]
},
{
"id": "usda-15443",
"ar": "خبز نان",
"en": "Bread, naan, plain, refrigerated",
"cat": "grains",
"kcal": 291.0,
"p": 9.6,
"c": 50.4,
"f": 5.7,
"fiber": 2.2,
"portions": [
{
"label": "رغيف",
"g": 90
}
]
},
{
"id": "usda-18453",
"ar": "تورتيا دقيق",
"en": "Tortillas, ready-to-bake or -fry, flour, refrigerated",
"cat": "grains",
"kcal": 306.0,
"p": 8.2,
"c": 49.4,
"f": 8.0,
"fiber": 3.5,
"portions": [
{
"label": "رغيف",
"g": 45
}
]
},
{
"id": "usda-18070",
"ar": "كورن فليكس",
"en": "Cereals ready-to-eat, RALSTON Corn Flakes",
"cat": "grains",
"kcal": 384.0,
"p": 5.9,
"c": 88.0,
"f": 0.9,
"fiber": 2.7,
"portions": [
{
"label": "كوب",
"g": 28
}
]
},
{
"id": "usda-13820",
"ar": "بطاطس مخبوزة بالقشر",
"en": "Potatoes, baked, flesh and skin, without salt",
"cat": "grains",
"kcal": 93.0,
"p": 2.5,
"c": 21.2,
"f": 0.1,
"fiber": 2.2,
"portions": [
{
"label": "حبة متوسطة",
"g": 173
}
]
},
{
"id": "usda-12311",
"ar": "بطاطا حلوة مخبوزة",
"en": "Sweet potato, cooked, baked in skin, flesh, without salt",
"cat": "grains",
"kcal": 90.0,
"p": 2.0,
"c": 20.7,
"f": 0.2,
"fiber": 3.3,
"portions": [
{
"label": "حبة متوسطة",
"g": 114
}
]
},
{
"id": "usda-13845",
"ar": "بطاطس مقلية (مجمدة)",
"en": "Potatoes, french fried, all types, salt not added in processing, frozen",
"cat": "grains",
"kcal": 168.0,
"p": 2.7,
"c": 28.7,
"f": 5.2,
"fiber": 2.6,
"portions": []
},
{
"id": "usda-15936",
"ar": "عدس مطبوخ",
"en": "Lentils, mature seeds, cooked, boiled, without salt",
"cat": "legumes",
"kcal": 116.0,
"p": 9.0,
"c": 20.1,
"f": 0.4,
"fiber": 7.9,
"portions": [
{
"label": "كوب",
"g": 198
}
]
},
{
"id": "usda-17223",
"ar": "حمص حب معلب (مصفّى)",
"en": "Chickpeas (garbanzo beans, bengal gram), mature seeds, canned, drained",
"cat": "legumes",
"kcal": 138.0,
"p": 7.0,
"c": 22.9,
"f": 2.5,
"fiber": 6.3,
"portions": [
{
"label": "كوب",
"g": 152
}
]
},
{
"id": "usda-17175",
"ar": "فول مطبوخ",
"en": "Broadbeans (fava beans), mature seeds, cooked, boiled, without salt",
"cat": "legumes",
"kcal": 110.0,
"p": 7.6,
"c": 19.7,
"f": 0.4,
"fiber": 5.4,
"portions": [
{
"label": "كوب",
"g": 170
}
]
},
{
"id": "usda-17214",
"ar": "فاصوليا حمراء مطبوخة",
"en": "Beans, kidney, all types, mature seeds, cooked",
"cat": "legumes",
"kcal": 127.0,
"p": 8.7,
"c": 22.8,
"f": 0.5,
"fiber": 6.4,
"portions": [
{
"label": "كوب",
"g": 177
}
]
},
{
"id": "usda-15969",
"ar": "حمص بطحينة (منزلي)",
"en": "Hummus, home prepared",
"cat": "legumes",
"kcal": 177.0,
"p": 4.9,
"c": 20.1,
"f": 8.6,
"fiber": 4.0,
"portions": [
{
"label": "ملعقة كبيرة",
"g": 15
}
]
},
{
"id": "usda-15970",
"ar": "فلافل (منزلي)",
"en": "Falafel, home-prepared",
"cat": "legumes",
"kcal": 333.0,
"p": 13.3,
"c": 31.8,
"f": 17.8,
"fiber": 0.0,
"portions": [
{
"label": "حبة",
"g": 17
}
]
},
{
"id": "usda-13916",
"ar": "طحينة",
"en": "Seeds, sesame butter, tahini, from roasted and toasted kernels (most common type)",
"cat": "fats",
"kcal": 595.0,
"p": 17.0,
"c": 21.2,
"f": 53.8,
"fiber": 9.3,
"portions": [
{
"label": "ملعقة كبيرة",
"g": 15
}
]
},
{
"id": "usda-12019",
"ar": "تمر مجدول",
"en": "Dates, medjool",
"cat": "fruit",
"kcal": 277.0,
"p": 1.8,
"c": 75.0,
"f": 0.2,
"fiber": 6.7,
"portions": [
{
"label": "حبة",
"g": 24
}
]
},
{
"id": "usda-15324",
"ar": "تمر (دقلة نور)",
"en": "Dates, deglet noor",
"cat": "fruit",
"kcal": 282.0,
"p": 2.5,
"c": 75.0,
"f": 0.4,
"fiber": 8.0,
"portions": [
{
"label": "حبة",
"g": 7
}
]
},
{
"id": "usda-17366",
"ar": "موز",
"en": "Bananas, raw",
"cat": "fruit",
"kcal": 89.0,
"p": 1.1,
"c": 22.8,
"f": 0.3,
"fiber": 2.6,
"portions": [
{
"label": "حبة متوسطة",
"g": 118
}
]
},
{
"id": "usda-15286",
"ar": "تفاح بالقشر",
"en": "Apples, raw, with skin",
"cat": "fruit",
"kcal": 52.0,
"p": 0.3,
"c": 13.8,
"f": 0.2,
"fiber": 2.4,
"portions": [
{
"label": "حبة متوسطة",
"g": 182
}
]
},
{
"id": "usda-12877",
"ar": "برتقال",
"en": "Oranges, raw",
"cat": "fruit",
"kcal": 47.0,
"p": 0.9,
"c": 11.8,
"f": 0.1,
"fiber": 2.4,
"portions": [
{
"label": "حبة متوسطة",
"g": 131
}
]
},
{
"id": "usda-11646",
"ar": "بطيخ",
"en": "Watermelon, raw",
"cat": "fruit",
"kcal": 30.0,
"p": 0.6,
"c": 7.6,
"f": 0.2,
"fiber": 0.4,
"portions": [
{
"label": "كوب مقطع",
"g": 152
}
]
},
{
"id": "usda-13637",
"ar": "مانجو",
"en": "Mangos, raw",
"cat": "fruit",
"kcal": 60.0,
"p": 0.8,
"c": 15.0,
"f": 0.4,
"fiber": 1.6,
"portions": [
{
"label": "كوب مقطع",
"g": 165
}
]
},
{
"id": "usda-11643",
"ar": "فراولة",
"en": "Strawberries, raw",
"cat": "fruit",
"kcal": 32.0,
"p": 0.7,
"c": 7.7,
"f": 0.3,
"fiber": 2.0,
"portions": [
{
"label": "كوب",
"g": 152
}
]
},
{
"id": "usda-18104",
"ar": "عنب",
"en": "Grapes, american type (slip skin), raw",
"cat": "fruit",
"kcal": 67.0,
"p": 0.6,
"c": 17.2,
"f": 0.4,
"fiber": 0.9,
"portions": [
{
"label": "كوب",
"g": 92
}
]
},
{
"id": "usda-12898",
"ar": "كمثرى",
"en": "Pears, raw",
"cat": "fruit",
"kcal": 57.0,
"p": 0.4,
"c": 15.2,
"f": 0.1,
"fiber": 3.1,
"portions": [
{
"label": "حبة متوسطة",
"g": 178
}
]
},
{
"id": "usda-12904",
"ar": "أناناس",
"en": "Pineapple, raw",
"cat": "fruit",
"kcal": 50.0,
"p": 0.5,
"c": 13.1,
"f": 0.1,
"fiber": 1.4,
"portions": [
{
"label": "كوب مقطع",
"g": 165
}
]
},
{
"id": "usda-12914",
"ar": "رمان",
"en": "Pomegranates, raw",
"cat": "fruit",
"kcal": 83.0,
"p": 1.7,
"c": 18.7,
"f": 1.2,
"fiber": 4.0,
"portions": []
},
{
"id": "usda-18087",
"ar": "تين مجفف",
"en": "Figs, dried, uncooked",
"cat": "fruit",
"kcal": 249.0,
"p": 3.3,
"c": 63.9,
"f": 0.9,
"fiber": 9.8,
"portions": [
{
"label": "حبة",
"g": 8
}
]
},
{
"id": "usda-11993",
"ar": "زبيب",
"en": "Raisins, dark, seedless",
"cat": "fruit",
"kcal": 299.0,
"p": 3.3,
"c": 79.3,
"f": 0.3,
"fiber": 4.5,
"portions": []
},
{
"id": "usda-15303",
"ar": "أفوكادو",
"en": "Avocados, raw",
"cat": "fruit",
"kcal": 160.0,
"p": 2.0,
"c": 8.5,
"f": 14.7,
"fiber": 6.7,
"portions": [
{
"label": "نصف حبة",
"g": 100
}
]
},
{
"id": "usda-14184",
"ar": "طماطم",
"en": "Tomatoes, red, ripe, raw",
"cat": "veg",
"kcal": 18.0,
"p": 0.9,
"c": 3.9,
"f": 0.2,
"fiber": 1.2,
"portions": [
{
"label": "حبة متوسطة",
"g": 123
}
]
},
{
"id": "usda-12237",
"ar": "خيار بالقشر",
"en": "Cucumber, with peel, raw",
"cat": "veg",
"kcal": 15.0,
"p": 0.7,
"c": 3.6,
"f": 0.1,
"fiber": 0.5,
"portions": [
{
"label": "حبة",
"g": 300
}
]
},
{
"id": "usda-13027",
"ar": "خس روماني",
"en": "Lettuce, cos or romaine, raw",
"cat": "veg",
"kcal": 17.0,
"p": 1.2,
"c": 3.3,
"f": 0.3,
"fiber": 2.1,
"portions": [
{
"label": "كوب مقطع",
"g": 47
}
]
},
{
"id": "usda-13727",
"ar": "بصل",
"en": "Onions, raw",
"cat": "veg",
"kcal": 40.0,
"p": 1.1,
"c": 9.3,
"f": 0.1,
"fiber": 1.7,
"portions": []
},
{
"id": "usda-14120",
"ar": "جزر",
"en": "Carrots, raw",
"cat": "veg",
"kcal": 41.0,
"p": 0.9,
"c": 9.6,
"f": 0.2,
"fiber": 2.8,
"portions": [
{
"label": "حبة متوسطة",
"g": 61
}
]
},
{
"id": "usda-12290",
"ar": "سبانخ طازجة",
"en": "Spinach, raw",
"cat": "veg",
"kcal": 23.0,
"p": 2.9,
"c": 3.6,
"f": 0.4,
"fiber": 2.2,
"portions": [
{
"label": "كوب",
"g": 30
}
]
},
{
"id": "usda-13694",
"ar": "بروكلي مسلوق",
"en": "Broccoli, cooked, boiled, drained, without salt",
"cat": "veg",
"kcal": 35.0,
"p": 2.4,
"c": 7.2,
"f": 0.4,
"fiber": 3.3,
"portions": [
{
"label": "كوب",
"g": 156
}
]
},
{
"id": "usda-13702",
"ar": "ملفوف",
"en": "Cabbage, raw",
"cat": "veg",
"kcal": 25.0,
"p": 1.3,
"c": 5.8,
"f": 0.1,
"fiber": 2.5,
"portions": []
},
{
"id": "usda-13835",
"ar": "فلفل أحمر حلو",
"en": "Peppers, sweet, red, raw",
"cat": "veg",
"kcal": 26.0,
"p": 1.0,
"c": 6.0,
"f": 0.3,
"fiber": 2.1,
"portions": []
},
{
"id": "usda-13072",
"ar": "كوسة مسلوقة",
"en": "Squash, summer, zucchini, cooked, boiled",
"cat": "veg",
"kcal": 15.0,
"p": 1.1,
"c": 2.7,
"f": 0.4,
"fiber": 1.0,
"portions": []
},
{
"id": "usda-13009",
"ar": "باذنجان مسلوق",
"en": "Eggplant, cooked, boiled, drained, without salt",
"cat": "veg",
"kcal": 35.0,
"p": 0.8,
"c": 8.7,
"f": 0.2,
"fiber": 2.5,
"portions": []
},
{
"id": "usda-13041",
"ar": "بامية مسلوقة",
"en": "Okra, cooked, boiled, drained, without salt",
"cat": "veg",
"kcal": 22.0,
"p": 1.9,
"c": 4.5,
"f": 0.2,
"fiber": 2.5,
"portions": []
},
{
"id": "usda-15011",
"ar": "زيت زيتون",
"en": "Oil, olive, salad or cooking",
"cat": "fats",
"kcal": 884.0,
"p": 0.0,
"c": 0.0,
"f": 100.0,
"fiber": 0.0,
"portions": [
{
"label": "ملعقة كبيرة",
"g": 13.5
}
]
},
{
"id": "usda-16917",
"ar": "زبدة مملحة",
"en": "Butter, salted",
"cat": "fats",
"kcal": 717.0,
"p": 0.9,
"c": 0.1,
"f": 81.1,
"fiber": 0.0,
"portions": [
{
"label": "ملعقة صغيرة",
"g": 5
}
]
},
{
"id": "usda-15984",
"ar": "زبدة فول سوداني",
"en": "Peanut butter, chunk style, without salt",
"cat": "fats",
"kcal": 589.0,
"p": 24.1,
"c": 21.6,
"f": 49.9,
"fiber": 8.0,
"portions": [
{
"label": "ملعقة كبيرة",
"g": 16
}
]
},
{
"id": "usda-14294",
"ar": "لوز",
"en": "Nuts, almonds",
"cat": "fats",
"kcal": 579.0,
"p": 21.2,
"c": 21.6,
"f": 49.9,
"fiber": 12.5,
"portions": [
{
"label": "حفنة (23 حبة)",
"g": 28
}
]
},
{
"id": "usda-14298",
"ar": "كاجو محمص",
"en": "Nuts, cashew nuts, dry roasted, without salt added",
"cat": "fats",
"kcal": 574.0,
"p": 15.3,
"c": 32.7,
"f": 46.4,
"fiber": 3.0,
"portions": []
},
{
"id": "usda-13914",
"ar": "جوز (عين الجمل)",
"en": "Nuts, walnuts, english",
"cat": "fats",
"kcal": 654.0,
"p": 15.2,
"c": 13.7,
"f": 65.2,
"fiber": 6.7,
"portions": []
},
{
"id": "usda-13912",
"ar": "فستق حلبي محمص",
"en": "Nuts, pistachio nuts, dry roasted, without salt added",
"cat": "fats",
"kcal": 572.0,
"p": 21.1,
"c": 28.3,
"f": 45.8,
"fiber": 10.3,
"portions": []
},
{
"id": "usda-13420",
"ar": "عسل",
"en": "Honey",
"cat": "sweets",
"kcal": 304.0,
"p": 0.3,
"c": 82.4,
"f": 0.0,
"fiber": 0.2,
"portions": [
{
"label": "ملعقة كبيرة",
"g": 21
}
]
},
{
"id": "usda-13435",
"ar": "سكر أبيض",
"en": "Sugars, granulated",
"cat": "sweets",
"kcal": 387.0,
"p": 0.0,
"c": 100.0,
"f": 0.0,
"fiber": 0.0,
"portions": [
{
"label": "ملعقة صغيرة",
"g": 4
}
]
},
{
"id": "usda-14000",
"ar": "شوكولاتة داكنة 70–85%",
"en": "Chocolate, dark, 70-85% cacao solids",
"cat": "sweets",
"kcal": 598.0,
"p": 7.8,
"c": 45.9,
"f": 42.6,
"fiber": 10.9,
"portions": [
{
"label": "مربع",
"g": 10
}
]
},
{
"id": "usda-18403",
"ar": "كرواسون بالزبدة",
"en": "Croissants, butter",
"cat": "sweets",
"kcal": 406.0,
"p": 8.2,
"c": 45.8,
"f": 21.0,
"fiber": 2.6,
"portions": [
{
"label": "حبة متوسطة",
"g": 57
}
]
},
{
"id": "usda-14044",
"ar": "بيتزا جبن (مجمدة مطبوخة)",
"en": "Pizza, cheese topping, regular crust, frozen, cooked",
"cat": "sweets",
"kcal": 268.0,
"p": 10.4,
"c": 29.0,
"f": 12.3,
"fiber": 2.2,
"portions": [
{
"label": "شريحة",
"g": 100
}
]
},
{
"id": "usda-18268",
"ar": "مشروب غازي (كولا)",
"en": "Beverages, carbonated, cola",
"cat": "drinks",
"kcal": 42.0,
"p": 0.0,
"c": 10.4,
"f": 0.3,
"fiber": 0.0,
"portions": [
{
"label": "علبة",
"g": 355
}
]
},
{
"id": "usda-12880",
"ar": "عصير برتقال",
"en": "Orange juice, chilled",
"cat": "drinks",
"kcal": 49.0,
"p": 0.7,
"c": 11.5,
"f": 0.1,
"fiber": 0.3,
"portions": [
{
"label": "كوب",
"g": 249
}
]
},
{
"id": "usda-15488",
"ar": "قهوة مقطرة (بدون إضافات)",
"en": "Beverages, coffee, brewed, prepared with tap water",
"cat": "drinks",
"kcal": 1.0,
"p": 0.1,
"c": 0.0,
"f": 0.0,
"fiber": 0.0,
"portions": [
{
"label": "كوب",
"g": 237
}
]
},
{
"id": "usda-18287",
"ar": "شاي أسود (بدون سكر)",
"en": "Beverages, tea, black, brewed, prepared with tap water",
"cat": "drinks",
"kcal": 1.0,
"p": 0.0,
"c": 0.3,
"f": 0.0,
"fiber": 0.0,
"portions": [
{
"label": "كوب",
"g": 237
}
]
}
]
