# Second Gift

Fundraising assistant for animal shelters and rescuers. Entry to the Kaggle hackathon "PetFinder.my - AI Fur Good".

Paste a donation log. The page ranks past donors by expected value, suggests an ask for each one and writes a personal message. It creates signed gift links and checks payments, applying a sponsor match once per person on money that really arrived.

- Live page: `index.html` (everything runs in the browser, no server, no data uploaded). Donor page: `give.html`. Payments are simulated.
- Model: `model.js`, two monotonic gradient-boosted tree models (31 KB) trained in `notebook/second_gift.ipynb` on the Karlan & List (2007) charitable giving experiment (CC0, doi:10.7910/DVN/27853).
- Tests: `node tests/test.js` (22 checks, including browser/notebook parity on 500 donors).

Code and text were written with the help of an AI assistant (Claude).
