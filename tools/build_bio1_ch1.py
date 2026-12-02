# Generates practice/biology-1/chapter-1/book-data.js from botany_chapter_1.md (+ figure placement + captions)
import json, os, re, sys
# usage: python3 tools/build_bio1_ch1.py path/to/botany_chapter_1.md   (run from the repo root)
SRC=sys.argv[1]
OUT='practice/biology-1/chapter-1/book-data.js'
IMG='assets/img/bio1-ch1'
C={
'page02_miller_urey_apparatus':'মিলার-ইউরে পরীক্ষার যন্ত্র','page03_endosymbiotic_process':'এন্ডোসিমবায়োটিক প্রক্রিয়া',
'page03_fig_1_01_animal_cell':'চিত্র ১.০১: প্রাণিকোষ','page09_plant_cell_3d':'উদ্ভিদকোষ (ত্রিমাত্রিক)','page11_fig_1_02_plant_cell_2d':'চিত্র ১.০২: উদ্ভিদকোষ (দ্বিমাত্রিক)',
'page12_fig_1_03a_plant_cell_wall':'চিত্র ১.০৩(ক): কোষ প্রাচীর','page12_fig_1_03b_cell_wall_structure':'চিত্র ১.০৩(খ): কোষ প্রাচীরের গঠন',
'page14_fig_1_04_danielli_davson_model':'চিত্র ১.০৪: ড্যানিয়েলি-ডেভসন মডেল','page14_fig_1_05_phospholipid_bilayer':'চিত্র ১.০৫: ফসফোলিপিড দ্বিস্তর',
'page15_fig_1_06_fluid_mosaic_model':'চিত্র ১.০৬: ফ্লুইড-মোজাইক মডেল','page09_fluid_mosaic_model_3d':'ফ্লুইড-মোজাইক মডেল (ত্রিমাত্রিক)',
'page19_fig_1_07_ribosome':'চিত্র ১.০৭: রাইবোসোম','page21_fig_1_08_golgi_body':'চিত্র ১.০৮: গলগি বডি','page22_fig_1_09_lysosome':'চিত্র ১.০৯: লাইসোসোম',
'page24_fig_1_10_endoplasmic_reticulum':'চিত্র ১.১০: এন্ডোপ্লাজমিক রেটিকুলাম','page25_fig_1_11_mitochondria':'চিত্র ১.১১: মাইটোকন্ড্রিয়ন','page10_mitochondria_3d':'মাইটোকন্ড্রিয়া (ত্রিমাত্রিক)',
'page10_chloroplast_3d':'ক্লোরোপ্লাস্ট (ত্রিমাত্রিক)','page28_fig_1_12_chloroplast_simplified':'চিত্র ১.১২: ক্লোরোপ্লাস্ট (সরলীকৃত)','page29_fig_1_13_chloroplast_granum':'চিত্র ১.১৩: গ্রানাম',
'page31_fig_1_14_centrosome_centriole':'চিত্র ১.১৪: সেন্ট্রোসোম ও সেন্ট্রিওল','page31_fig_1_15_microtubules':'চিত্র ১.১৫: মাইক্রোটিউবিউল',
'page34_fig_1_16_nucleus':'চিত্র ১.১৬: নিউক্লিয়াস','page34_fig_1_17_nuclear_pore':'চিত্র ১.১৭: নিউক্লিয়ার পোর',
'page39_fig_1_18_chromosome_packaging':'চিত্র ১.১৮: ক্রোমোসোমের প্যাকেজিং','page40_fig_1_19_chromosome_gross_structure':'চিত্র ১.১৯: ক্রোমোসোমের স্থূল গঠন',
'page42_fig_1_20_chromosome_centromere_number':'চিত্র ১.২০: সেন্ট্রোমিয়ার সংখ্যা','page42_fig_1_21_chromosome_shapes':'চিত্র ১.২১: ক্রোমোসোমের আকৃতি',
'page45_fig_1_22_pentose_sugars':'চিত্র ১.২২: পেন্টোজ শর্করা','page46_fig_1_23_purines_pyrimidines':'চিত্র ১.২৩: পিউরিন ও পিরিমিডিন','page46_phosphoric_acid':'ফসফরিক অ্যাসিড',
'page46_fig_1_24_nucleoside_adenosine':'চিত্র ১.২৪: নিউক্লিওসাইড (অ্যাডিনোসিন)','page47_fig_1_25_nucleotides_dAMP_dCMP':'চিত্র ১.২৫: নিউক্লিওটাইড (dAMP, dCMP)',
'page49_fig_1_26_dna_segment':'চিত্র ১.২৬: DNA-এর অংশ','page49_fig_1_27_dna_double_helix':'চিত্র ১.২৭: DNA ডাবল হেলিক্স','page50_fig_1_28_dna_hydrogen_bonding':'চিত্র ১.২৮: হাইড্রোজেন বন্ধন',
'page51_dna_double_helix_color':'DNA ডাবল হেলিক্স (রঙিন)','page51_dna_base_pairing_color':'বেস পেয়ারিং (রঙিন)','page51_dna_replication_color':'DNA রেপ্লিকেশন (রঙিন)',
'page52_transcription_color':'ট্রান্সক্রিপশন (রঙিন)','page52_translation_color':'ট্রান্সলেশন (রঙিন)',
'page54_fig_1_29_dna_chain':'চিত্র ১.২৯: DNA শৃঙ্খল','page54_fig_1_30_dna_replication_simplified':'চিত্র ১.৩০: রেপ্লিকেশন (সরলীকৃত)',
'page55_fig_1_31_rna_chain':'চিত্র ১.৩১: RNA শৃঙ্খল','page55_fig_1_32_trna_clover_leaf':'চিত্র ১.৩২: tRNA ক্লোভার-লিফ','page56_fig_1_33_mrna_structure':'চিত্র ১.৩৩: mRNA-এর গঠন','page57_fig_1_34_rrna':'চিত্র ১.৩৪: rRNA',
'page58_dna_replication_hypotheses':'রেপ্লিকেশনের তিন মতবাদ','page59_fig_1_35_helicase_ssbp':'চিত্র ১.৩৫: হেলিকেজ ও SSBP','page60_fig_1_36_replication_bubbles':'চিত্র ১.৩৬: রেপ্লিকেশন বাবল','page61_fig_1_37_dna_replication_process':'চিত্র ১.৩৭: রেপ্লিকেশন প্রক্রিয়া',
'page64_fig_1_38_transcription_process':'চিত্র ১.৩৮: ট্রান্সক্রিপশন','page65_fig_1_39_mrna_splicing':'চিত্র ১.৩৯: mRNA স্প্লাইসিং','page67_fig_1_40_reverse_transcription':'চিত্র ১.৪০: রিভার্স ট্রান্সক্রিপশন',
'page69_fig_1_41_translation_process':'চিত্র ১.৪১: ট্রান্সলেশন','page70_fig_1_42_central_dogma':'চিত্র ১.৪২: সেন্ট্রাল ডগমা','page74_fig_1_43_operon':'চিত্র ১.৪৩: অপেরন মডেল','page77_fig_1_44_genetic_code_rna':'চিত্র ১.৪৪: জেনেটিক কোড'}
have={f[:-4] for f in os.listdir(IMG)}
assert have==set(C), (have^set(C))
S=lambda *k:[next(s for s in C if x in s) for x in k]
# NOTE: five entries use source line numbers (514, 702, 721, 895, 1108) — update them if the markdown changes.
P=[ # (line prefix, [figure key fragments])
('## প্রথম কোষের সৃষ্টি',['miller','endosymbiotic']),('### (৩) প্রকৃতকোষী জীবদেহে',['fig_1_01']),
('## একটি আদর্শ উদ্ভিদকোষের গঠন',['plant_cell_3d','fig_1_02']),('### ভৌত গঠন (Physical structure)',['fig_1_03a','fig_1_03b']),
('### ভৌত গঠন (Physical Structure)',['fig_1_04','fig_1_05']),('### ফ্লুইড-মোজাইক মডেল',['fig_1_06','fluid_mosaic_model_3d']),
('### ১। রাইবোসোম',['fig_1_07']),('### ২। গলগি বডি',['fig_1_08']),('### ৩। লাইসোসোম',['fig_1_09']),('### ৪। এন্ডোপ্লাজমিক',['fig_1_10']),
(514,['fig_1_11','mitochondria_3d']),('### ৬। প্লাস্টিড',['chloroplast_3d','fig_1_12']),('#### ক্লোরোপ্লাস্টের ভৌত গঠন',['fig_1_13']),
('### ৭। সেন্ট্রিওল',['fig_1_14']),('#### (১) মাইক্রোটিউবিউল্স',['fig_1_15']),(702,['fig_1_16']),(721,['fig_1_17']),
('### ক্রোমোসোমের ভৌত গঠন',['fig_1_19']),('### ক্রোমোসোমের প্রকারভেদ',['fig_1_20','fig_1_21']),(895,['fig_1_18']),
('#### নিউক্লিক অ্যাসিডের মূল উপাদান',['fig_1_22','fig_1_23','phosphoric','fig_1_24','fig_1_25']),
('## ডিঅক্সিরাইবোনিউক্লিক অ্যাসিড',['fig_1_29','fig_1_26']),('#### Watson ও Crick',['fig_1_27','fig_1_28','dna_double_helix_color','base_pairing']),
('## রাইবোনিউক্লিক অ্যাসিড',['fig_1_31']),('### RNA-এর শ্রেণিবিভাগ',['fig_1_32','fig_1_33','fig_1_34']),
('## DNA অণুর রেপ্লিকেশন',['hypotheses','fig_1_30','replication_color']),('### অর্ধ-সংরক্ষণশীল',['fig_1_37','fig_1_36']),('#### ধাপ-১',['fig_1_35']),
('## ট্রান্সক্রিপশন (Transcription)',['transcription_color','fig_1_38']),('### (iv) প্রি-mRNA',['fig_1_39']),('## ট্রান্সলেশন (Translation)',['translation_color','fig_1_41']),
(1108,['fig_1_42','fig_1_40']),('**অপেরন মডেল (Operon Model)',['fig_1_43']),('## জেনেটিক কোড',['fig_1_44'])]
L=open(SRC,encoding='utf8').read().split('\n'); used=set(); out=[]; hit=set()
for ln,l in enumerate(L,1):
    out.append(l)
    for i,(pre,keys) in enumerate(P):
        if i not in hit and ((isinstance(pre,int) and pre==ln) or (isinstance(pre,str) and l.startswith(pre))):
            hit.add(i); out.append('')
            for k in keys:
                s=S(k)[0]; used.add(s); out.append(f'![{C[s]}](fig:{s})')
            out.append('')
assert len(hit)==len(P),[P[i][0] for i in range(len(P)) if i not in hit]
print('figures placed:',len(used),'of',len(C),'missing',set(C)-used)
js='"use strict";\n/* data only — generated from botany_chapter_1.md by build_book.py */\n(function(S){S.bio1ch1=S.bio1ch1||{};\nS.bio1ch1.figs='+json.dumps(C,ensure_ascii=False)+';\nS.bio1ch1.book='+json.dumps('\n'.join(out),ensure_ascii=False)+';\n})(window.Study=window.Study||{});\n'
open(OUT,'w',encoding='utf8').write(js); print(len(js)//1024,'KB')
