## Problem

Most Bangla typed on phones is written in English letters, and everyone spells it differently: *bhalobashi*, *valobasi*, *bhalobasi*. Phonetic keyboards use fixed rules and expect one exact spelling.

## Approach

1. Train a small character-level Transformer (2.2 million parameters) on 94,546 pairs written by native speakers.
2. Suggest several Bangla spellings for each word, some free and some limited to 60,000 known words.
3. Use a Bangla language model to choose the spelling that fits the sentence.
4. Shrink the models to 5.6 MB and write a JavaScript engine to run them in the browser, so nothing typed leaves the device.

## What I learned

**A search limited to real words first made things worse.** It stopped early at common words, cutting “Aminake”, a name with a case ending, down to “ami”, which means “I”. A penalty for those shortcuts fixed it, and it became the biggest gain after the language model.

**Check the sign of every tuned weight.** My first tuning run only allowed a bonus where a penalty was needed, so it could never find the right setting. Fixing it took word errors from 20.8% to 19.8%.

**Smaller cost nothing.** Storing the model in 8 bits cut the download by four and left accuracy the same.

**Where it stands.** Google’s Dakshina paper reports 18.6% word error for its best sentence system on this data. Likhi is close, in a browser. The metrics differ slightly, so treat the comparison as approximate.
