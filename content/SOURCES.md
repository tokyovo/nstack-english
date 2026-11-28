# Content sources

Every unit and item names a `source` (an item without one uses its unit's). Each source id used in `content/` must have a row here; the content test (`src/content/content.test.ts`) reads the first column.

Outside data may be added only with a licence that allows commercial use, checked on the source's own page, fetched by a pinned script in the repo, with its attribution written here. Candidates and their licences are in `.nstack/research.md` ("Content sources").

| Id | What | Licence | Commercial use | Attribution |
|---|---|---|---|---|
| `original` | Words, translations, examples, usage notes and exercises written for this app | Owned by the app's publisher | Yes | None needed |

## Pictures

Word pictures and profile avatars are Microsoft Fluent Emoji 3D ([microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji), MIT licence, Copyright (c) Microsoft Corporation; commercial use allowed). `npm run pictures` fetches the 3D PNG of each slug from the commit pinned in `src/pictures/sources.ts`, resizes it to 192 px with ffmpeg into `assets/pictures/`, and rewrites the list below. A word names its picture by slug (`"picture": "cat_face"`); a word nothing can picture says `"abstract": true`.

| Id | What | Licence | Commercial use | Attribution |
|---|---|---|---|---|
| `fluent-emoji-3d` | Pictures in `assets/pictures/` | MIT | Yes | Microsoft Fluent Emoji, Copyright (c) Microsoft Corporation, MIT licence |

<!-- pictures:start (written by `npm run pictures`) -->
`abacus`, `airplane`, `alarm_clock`, `angry_face`, `artist_palette`, `automobile`, `baby`, `backpack`, `baguette_bread`, `balloon`, `banana`, `beach_with_umbrella`, `bear`, `bed`, `bellhop_bell`, `bird`, `black_circle`, `blue_book`, `blue_circle`, `boy`, `briefcase`, `bus`, `cat_face`, `chair`, `chicken`, `closed_book`, `cloud_with_rain`, `cold_face`, `cook`, `cooked_rice`, `cooking`, `couch_and_lamp`, `cow_face`, `crayon`, `dog_face`, `dollar_banknote`, `droplet`, `drum`, `duck`, `e-mail`, `ear`, `eight_oclock`, `eye`, `face_savoring_food`, `face_with_head-bandage`, `face_with_thermometer`, `fearful_face`, `fish`, `flexed_biceps`, `foot`, `fork_and_knife`, `fork_and_knife_with_plate`, `fox`, `frowning_face`, `girl`, `glass_of_milk`, `globe_with_meridians`, `grapes`, `green_circle`, `grinning_face`, `handbag`, `handshake`, `health_worker`, `hot_beverage`, `hot_face`, `hourglass_not_done`, `house`, `house_with_garden`, `identification_card`, `input_numbers`, `keycap_1`, `keycap_10`, `keycap_2`, `keycap_3`, `keycap_4`, `keycap_5`, `keycap_6`, `keycap_7`, `keycap_8`, `keycap_9`, `koala`, `laptop`, `left_arrow`, `light_bulb`, `locomotive`, `man`, `man_in_tuxedo`, `mantelpiece_clock`, `memo`, `mobile_phone`, `mouth`, `necktie`, `neutral_face`, `nose`, `office_worker`, `old_man`, `old_woman`, `oncoming_automobile`, `open_book`, `orange_book`, `panda`, `pear`, `pen`, `pencil`, `people_hugging`, `person_cartwheeling`, `person_in_bed`, `pig_face`, `pill`, `pineapple`, `pink_heart`, `pot_of_food`, `poultry_leg`, `printer`, `purple_circle`, `rabbit_face`, `raised_hand`, `receipt`, `red_apple`, `red_circle`, `red_question_mark`, `right_arrow`, `robot`, `sailboat`, `school`, `seven_oclock`, `shopping_cart`, `sleeping_face`, `snowflake`, `soccer_ball`, `spiral_calendar`, `station`, `steaming_bowl`, `straight_ruler`, `strawberry`, `sun`, `sun_behind_cloud`, `sun_with_face`, `sunrise`, `tangerine`, `taxi`, `teacher`, `teacup_without_handle`, `technologist`, `teddy_bear`, `telephone_receiver`, `thinking_face`, `thumbs_down`, `thumbs_up`, `tiger_face`, `tired_face`, `toilet`, `two_hearts`, `umbrella`, `watermelon`, `waving_hand`, `white_circle`, `woman`, `woman_with_veil`, `wrench`, `yellow_circle`
<!-- pictures:end -->
