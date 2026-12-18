# Combat sprite provenance

All six source archives were downloaded from the official Sprite Fusion download links. Every TypeScript header names Hugo Duprez and the MIT License. The full notice is in LICENSE.txt. Existing character art, animation XML and PMDCollab credits are unchanged.

The downloads are animation generators. Each was sampled offline with a transparent background into a 4×4 atlas of 16 frames. All game draws use local PNGs, nearest sampling and the existing gameplay camera. Source shake, flash, darkness and network callbacks are absent. The standalone VFX generation kit contains the sampling scripts.

| Official page | Source | SHA-256 of downloaded ZIP | Adaptation |
|---|---|---|---|
| [slash](https://www.spritefusion.com/pixel-art-vfx/slash) | [slash.ts](https://www.spritefusion.com/downloads/pixel-art-vfx/slash.zip) | fdb66187c1e4aa4f3cb1ae6c96e3af0db5246f2242d76fab4f11f8d65dd31142 | slash.png • 128px cells, gold/ivory and violet ramp, rightward 3.9 rad sweep, reduced hold, echo. lilac, shade, steel and ghost are palette variants. |
| [holy-light](https://www.spritefusion.com/pixel-art-vfx/holy-light) | [holy-light.ts](https://www.spritefusion.com/downloads/pixel-art-vfx/holy-light.zip) | 5663c29324810d2eabf69648c071f3579b5bd32a99e4a003cc99d7b2d737fe4d | holy.png • 224×176 cells. Condensed column and ripple with a tapered upper crop and shortened hold. |
| [ice](https://www.spritefusion.com/pixel-art-vfx/ice) | [ice.ts](https://www.spritefusion.com/downloads/pixel-art-vfx/ice.zip) | 85825b0f1a75e26ac2ad08594774dcd179351b8a7f690273ef6169ba023aba6b | crystal.png • 128px cells, crystals preset, short hold and shatter. |
| [snow](https://www.spritefusion.com/pixel-art-vfx/snow) | [snow.ts](https://www.spritefusion.com/downloads/pixel-art-vfx/snow.zip) | edebe08f48d63e2fab2e8294520645dcb650cb6b902a13602c7e538968a97375 | snow.png • 128px cells, directional drift at wind 115, cropped local gust and storm layers. |
| [explosion](https://www.spritefusion.com/pixel-art-vfx/explosion) | [explosion.ts](https://www.spritefusion.com/downloads/pixel-art-vfx/explosion.zip) | 885d1373b4d61867bc4c30bb8a4d99ebf42a840afa919b0d0a354112df7f3507 | earth.png • 128px cells, fire parameter 0, small dust burst, earthen chunks and shockwave. |
| [shield](https://www.spritefusion.com/pixel-art-vfx/shield) | [shield.ts](https://www.spritefusion.com/downloads/pixel-art-vfx/shield.zip) | cd5c47e2e9ed61b5daf0a57c6d087d40129245cdb1346d62547e48b532495554 | shield.png • 128px cells, short-duration lattice and single animated deflection. |

## Additional original work

The 96px cells in crest, stone, spray, hook, shard, spark and whip are original raster sequences authored for this project. The runtime adds the seal, segmented light, glint, projected lane limits, cast and hit registration. No paid assets, ripped game art or other external effect packs are included.

## Packaged PNG hashes

- crest.png  70effb5b32e8d406139dd0d70e73d8518ad0a5f2c35bea665da94db521419131
- crystal.png  ae1af0b09510a6f2382cbaa50de73bfddfde2bad14c4fdedae471369d7fa3ef4
- earth.png  9d33127a88669764db5e0ac278f2d9ccd23ab32ed9b49ce8a763839bd648ed4f
- ghost.png  66e625c9f1dcd65cc26eba70649e61c0ba438880ffdeae134359035e456371e6
- holy.png  bf6358f7cfa7b294b88890ecaedebcb8fccb78ec5340dbdb8ef4d4ad491e979e
- hook.png  742757831bb835df3df3326ccc03f91c90c2436c658ae421cd89ab96164797d5
- lilac.png  755549796a76f1d7745dc8664277bf3951fd828b5e4b46e7bcf94c71004d4195
- shade.png  ae685c8e35add4322531f1d590f89ae31e7cf1193d09cf17b7422481566c4f05
- shard.png  0a89b8020d96a60a9279afe73c579582408f643350d44ef690e6606a2b1ae7a1
- shield.png  88524e307ce80e2496aa2a6ad7f0196e8086fd503341eda88b62bcb9e0b4e8fe
- slash.png  e2395ff1597585946e5376903974c0891f4338e0ab7016492c37cb0d1b6187e8
- snow.png  325f0f83c1dde1a0149fb0a01d3d36378db79a32eeb959fc91acf83756b97238
- spark.png  7ff14d7c5aa8c7b209b2da0a7f2daefb3ae9a8af1a1be41d8b132499ed98f2b5
- spray.png  36540bf43ffbeec6e8d36eb3917cf4edeb09656184cc54af1bfab9ef9bfdaceb
- steel.png  e03d75083fbf96232d50694bf75b5fe2bce5dca5d3b47ffa193ac7ff727c4c0f
- stone.png  3bdcdd3a8653efacabca0ab2467edfcad53dfb03de7912d0e0bd3ab2bd4ec890
- whip.png  caa959e84c48fb1f179ae06727813be2f6cf2c2ab9eadc6161f524e7b93789cd
