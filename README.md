<p align="center">
  <a href="https://oyueo-mm.github.io/SortLab/"><img src="docs/readme/weaves.webp" width="100%" alt="버블, 힙, 병합, 팬케이크 정렬이 차례로 서로 다른 색 무늬를 그려 가는 모습" /></a>
</p>

<h1 align="center">정렬마다 무늬가 다르다</h1>

<p align="center">
  SortLab은 정렬 알고리즘 107가지의 도감이자 시뮬레이터입니다.<br />
  정렬이 끝날 때까지의 모든 순간을 한 장의 무늬로 펼쳐 보여 줍니다.
</p>

<p align="center">
  <a href="https://oyueo-mm.github.io/SortLab/"><b>SortLab 열기</b></a>
  &nbsp;·&nbsp; <a href="#도감">도감</a>
  &nbsp;·&nbsp; <a href="#시뮬레이터">시뮬레이터</a>
  &nbsp;·&nbsp; <a href="#직접-실행하기">직접 실행하기</a>
</p>

<br />

## 무늬 읽는 법

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/reading-dark.webp" />
  <img src="docs/readme/reading-light.webp" width="100%" alt="숫자 7, 3, 9, 1, 6, 10, 2, 8, 5, 4가 삽입 정렬을 거쳐 1부터 10까지 차례로 놓이는 과정을 색 띠로 그린 그림" />
</picture>

숫자 열 개를 삽입 정렬로 정렬한 그림입니다. **줄 하나가 자리 하나, 색이 그 자리에 놓인 값, 왼쪽에서 오른쪽이 시간**입니다. 아무 곳이나 세로로 자르면 그 순간의 배열이 나옵니다. 계단이 한 칸씩 내려가는 것은 정렬된 구간이 하나씩 늘어난다는 뜻입니다.

같은 숫자를 넣어도 방법이 다르면 무늬가 달라집니다. 힙 정렬은 큰 값이 위로 솟았다가 아래에 쌓이고, 병합 정렬은 비스듬한 단층을 남기고, 팬케이크 정렬은 뒤집힐 때마다 모자이크가 됩니다.

## 도감

<a href="https://oyueo-mm.github.io/SortLab/#/atlas">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/atlas-dark.webp" />
  <img src="docs/readme/atlas-light.webp" width="100%" alt="정렬 알고리즘 107가지의 무늬를 계열별로 모은 도판" />
</picture>
</a>

그림 속 무늬는 모두 실제 실행 기록입니다. 대부분 똑같은 숫자 48개를 정렬했고, 아주 느린 정렬만 더 적은 숫자를 썼습니다.

- 이름, 영어, 초성(`ㅂㅎ`), 별명(`거품`, `파이썬`)으로 찾고 안정성, 메모리, 처리할 수 있는 크기로 거릅니다.
- 배열을 거의 정렬된 것이나 역순으로 바꾸면 모든 무늬가 함께 바뀝니다.
- 정렬마다 원리 세 단계, 복잡도, 잘하는 것과 못하는 것, **화면을 움직이는 실제 코드**가 붙어 있습니다.
- 배열 형태 일곱 가지의 단계 수를 나란히 견주고, 배열이 커질 때 단계가 얼마나 느는지 그 자리에서 세어 n, n log n, n² 선 위에 그립니다.

전체 목록입니다. 이름을 누르면 바로 재생할 수 있습니다.

<details>
<summary><b>교환</b> 9가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [버블 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bubble) | Bubble Sort | O(n²) | O(1) | 안정 |
| [선택 정렬](https://oyueo-mm.github.io/SortLab/#/sort/selection) | Selection Sort | O(n²) | O(1) |  |
| [교환 정렬](https://oyueo-mm.github.io/SortLab/#/sort/exchange) | Exchange Sort | O(n²) | O(1) |  |
| [칵테일 정렬](https://oyueo-mm.github.io/SortLab/#/sort/cocktail) | Cocktail Shaker Sort | O(n²) | O(1) | 안정 |
| [빗 정렬](https://oyueo-mm.github.io/SortLab/#/sort/comb) | Comb Sort | O(n²) | O(1) |  |
| [그놈 정렬](https://oyueo-mm.github.io/SortLab/#/sort/gnome) | Gnome Sort | O(n²) | O(1) | 안정 |
| [홀짝 정렬](https://oyueo-mm.github.io/SortLab/#/sort/oddEven) | Odd-Even Sort | O(n²) | O(1) | 안정 |
| [양방향 선택 정렬](https://oyueo-mm.github.io/SortLab/#/sort/doubleSelection) | Double Selection Sort | O(n²) | O(1) |  |
| [빙고 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bingo) | Bingo Sort | O(n²) | O(1) |  |

</details>

<details>
<summary><b>삽입</b> 7가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [삽입 정렬](https://oyueo-mm.github.io/SortLab/#/sort/insertion) | Insertion Sort | O(n²) | O(1) | 안정 |
| [무작위 셸 정렬](https://oyueo-mm.github.io/SortLab/#/sort/randomizedShell) | Randomized Shell Sort (educational gap variant) | 간격 수열에 따라 다름 | O(n) |  |
| [이진 삽입 정렬](https://oyueo-mm.github.io/SortLab/#/sort/binaryInsertion) | Binary Insertion Sort | O(n²) | O(1) | 안정 |
| [쌍 삽입 정렬](https://oyueo-mm.github.io/SortLab/#/sort/pairInsertion) | Pair Insertion Sort | O(n²) | O(1) | 안정 |
| [이중 삽입 정렬](https://oyueo-mm.github.io/SortLab/#/sort/doubleInsertion) | Double Insertion Sort | O(n²) | O(n) |  |
| [셸 정렬](https://oyueo-mm.github.io/SortLab/#/sort/shell) | Shell Sort | 간격에 따라 다름 | O(1) |  |
| [라이브러리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/librarySort) | Library Sort (educational) | 이 구현 O(n²) | O(n) | 안정 |

</details>

<details>
<summary><b>퀵</b> 9가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [퀵 정렬 · Lomuto](https://oyueo-mm.github.io/SortLab/#/sort/quickLomuto) | Quick Sort · Lomuto | O(n log n) | O(log n) |  |
| [퀵 정렬 · Hoare](https://oyueo-mm.github.io/SortLab/#/sort/quickHoare) | Quick Sort · Hoare | O(n log n) | O(log n) |  |
| [블록 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/blockQuick) | BlockQuicksort (buffered-partition educational) | O(n log n) | O(log n) + 블록 버퍼 |  |
| [중앙값 3개 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/median3Quick) | Median-of-Three Quick Sort | O(n log n) | O(log n) |  |
| [무작위 피벗 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/randomQuick) | Random-Pivot Quick Sort | O(n log n) 기대 | O(log n) |  |
| [3방향 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/threeWayQuick) | Three-Way Quick Sort | O(n log n) | O(log n) |  |
| [듀얼 피벗 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/dualPivotQuick) | Dual-Pivot Quick Sort | O(n log n) | O(log n) |  |
| [안정 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/stableQuick) | Stable Quick Sort | O(n log n) | O(n) | 안정 |
| [PDQ 정렬 · 개선형](https://oyueo-mm.github.io/SortLab/#/sort/pdqSort) | Pattern-Defeating Quick Sort (enhanced educational) | O(n log n) 최악 보장 | O(log n) |  |

</details>

<details>
<summary><b>병합</b> 11가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/merge) | Merge Sort | O(n log n) | O(n) | 안정 |
| [루저 트리 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/loserTreeMerge) | Loser Tree K-Way Merge Sort | O(n log n) | O(n) | 안정 |
| [상향식 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bottomUpMerge) | Bottom-Up Merge Sort | O(n log n) | O(n) | 안정 |
| [자연 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/naturalMerge) | Natural Merge Sort | O(n log n) | O(n) | 안정 |
| [피크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/peeksort) | PeekSort (run-aware educational) | O(n log n) | O(n) | 안정 |
| [적응형 시버스 정렬](https://oyueo-mm.github.io/SortLab/#/sort/adaptiveShivers) | Adaptive ShiversSort (invariant-inspired) | O(n log n) | O(n) | 안정 |
| [3방향 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/threeWayMerge) | Three-Way Merge Sort | O(n log n) | O(n) | 안정 |
| [대칭 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/symMerge) | Symmetric In-Place Merge Sort | O(n log² n) 비교 상한 | O(log n) | 안정 |
| [4방향 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/kWayMerge) | 4-Way Merge Sort | O(n log n) | O(n) | 안정 |
| [제자리 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/inplaceMerge) | In-Place Merge Sort | O(n²) 이 구현 | O(log n) | 안정 |
| [드롭 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/dropMerge) | Drop-Merge Sort | O(n + k log k) | O(n) | 안정 |

</details>

<details>
<summary><b>힙·트리</b> 14가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [힙 정렬](https://oyueo-mm.github.io/SortLab/#/sort/heap) | Heap Sort | O(n log n) | O(1) |  |
| [페어링 힙 정렬](https://oyueo-mm.github.io/SortLab/#/sort/pairingHeap) | Pairing Heap Sort | 상각 O(n log n) | O(n) |  |
| [레드블랙 트리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/redBlackTree) | Red-Black Tree Sort | O(n log n) | O(n) | 안정 |
| [트립 정렬](https://oyueo-mm.github.io/SortLab/#/sort/treap) | Treap Sort | 기대 O(n log n) | O(n) | 안정 |
| [상향식 힙 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bottomUpHeap) | Bottom-up Heapsort | O(n log n) | O(1) |  |
| [4진 힙 정렬](https://oyueo-mm.github.io/SortLab/#/sort/fourAryHeap) | 4-ary Heapsort | O(n log n) | O(1) |  |
| [팝라 정렬](https://oyueo-mm.github.io/SortLab/#/sort/poplarSort) | Poplar-Inspired Heap Forest (educational binomial variant) | O(n log n) | O(n) |  |
| [트리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/tree) | Tree Sort | O(n log n) | O(n) | 안정 |
| [AVL 트리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/avlTree) | AVL Tree Sort | O(n log n) | O(n) | 안정 |
| [스플레이 트리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/splayTree) | Splay Tree Sort | 상각 O(n log n) | O(n) | 안정 |
| [토너먼트 정렬](https://oyueo-mm.github.io/SortLab/#/sort/tournament) | Tournament Sort | O(n log n) | O(n) |  |
| [약한 힙 정렬](https://oyueo-mm.github.io/SortLab/#/sort/weakHeap) | Weak Heap Sort | O(n log n) | O(n) |  |
| [카르테시안 트리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/cartesianTree) | Cartesian Tree Sort | O(n log n) | O(n) |  |
| [스무스 정렬](https://oyueo-mm.github.io/SortLab/#/sort/smoothStyle) | Smoothsort (Leonardo heaps) | O(n log n), 정렬 입력 O(n) | O(1) |  |

</details>

<details>
<summary><b>분포·기수</b> 15가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [계수 정렬](https://oyueo-mm.github.io/SortLab/#/sort/counting) | Counting Sort | O(n + k) | O(k) |  |
| [버킷 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bucket) | Bucket Sort | 평균 O(n + k) | O(n + k) | 안정 |
| [비둘기집 정렬](https://oyueo-mm.github.io/SortLab/#/sort/pigeonhole) | Pigeonhole Sort | O(n + k) | O(n + k) | 안정 |
| [버스트 정렬](https://oyueo-mm.github.io/SortLab/#/sort/burstsort) | Burstsort (numeric-string trie adaptation) | O(n · d) 키 길이에 비례 | O(n · d) | 안정 |
| [문자열 3방향 기수 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/stringRadixQuick) | 3-Way String Radix Quick Sort (numeric-string adaptation) | 평균 O(n·d) | O(n·d) |  |
| [샘플 정렬](https://oyueo-mm.github.io/SortLab/#/sort/sampleSort) | Sample Sort (sequential bucket variant) | 평균 O(n log n) 목표 | O(n) | 안정 |
| [IPS⁴o 표본 정렬](https://oyueo-mm.github.io/SortLab/#/sort/ips4o) | IPS4o-Inspired Sequential In-Place Samplesort (educational) | 분포에 따라 다름 | O(log n) + 분할 표본 |  |
| [스프레드 정렬](https://oyueo-mm.github.io/SortLab/#/sort/spreadsort) | Spreadsort-Inspired Numeric Radix (educational) | O(bn) 키 길이에 비례 | O(n) | 안정 |
| [기수 정렬 · LSD](https://oyueo-mm.github.io/SortLab/#/sort/radixLsd) | Radix Sort · LSD | O(d(n + k)) | O(n + k) | 안정 |
| [기수 정렬 · MSD](https://oyueo-mm.github.io/SortLab/#/sort/radixMsd) | Radix Sort · MSD | O(d(n + k)) | O(n + k) | 안정 |
| [이진 퀵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/binaryQuick) | Binary Quick Sort | O(bn) | O(b) |  |
| [아메리칸 플래그 정렬](https://oyueo-mm.github.io/SortLab/#/sort/americanFlag) | American Flag Sort | O(d(n+k)) | O(k logₖ n) |  |
| [플래시 정렬](https://oyueo-mm.github.io/SortLab/#/sort/flashSort) | Flash Sort (distribution variant) | 평균 O(n), 최악 O(n²) | O(n) |  |
| [프록스맵 정렬](https://oyueo-mm.github.io/SortLab/#/sort/proxmapSort) | Proxmap Sort | 입력 분포에 따라 다름 | O(n) | 안정 |
| [보간 정렬](https://oyueo-mm.github.io/SortLab/#/sort/interpolationSort) | Interpolation Sort | 분포에 따라 다름 | O(n) | 안정 |

</details>

<details>
<summary><b>하이브리드</b> 12가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [팀 정렬](https://oyueo-mm.github.io/SortLab/#/sort/timsort) | TimSort | O(n log n) | O(n) | 안정 |
| [태그 정렬](https://oyueo-mm.github.io/SortLab/#/sort/tagSort) | Tag Sort (stable indirect sort) | O(n log n) | O(n) | 안정 |
| [쿼드 정렬](https://oyueo-mm.github.io/SortLab/#/sort/quadSort) | Quad-Based Adaptive Merge (educational) | O(n log n) | O(n) | 안정 |
| [플럭스 정렬](https://oyueo-mm.github.io/SortLab/#/sort/fluxSort) | Fluxsort-Inspired Stable Partition (educational) | O(n log n) | O(n) | 안정 |
| [크럼 정렬](https://oyueo-mm.github.io/SortLab/#/sort/crumSort) | Crumsort-Inspired Partition Hybrid (educational) | O(n log n) | O(log n) |  |
| [블리트 정렬](https://oyueo-mm.github.io/SortLab/#/sort/blitsort) | Blitsort-Inspired Rotation Merge (educational) | 이 구현 최악 O(n² log n) | O(1) 추가 배열 | 안정 |
| [인트로 정렬](https://oyueo-mm.github.io/SortLab/#/sort/introsort) | Intro Sort | O(n log n) | O(log n) |  |
| [블록 삽입 병합 정렬](https://oyueo-mm.github.io/SortLab/#/sort/blockInsertion) | Block Insertion Merge Sort | O(n log n) | O(n) | 안정 |
| [그레일 버퍼 정렬 · 개선형](https://oyueo-mm.github.io/SortLab/#/sort/grailStyle) | Grail-Inspired √n-Buffered Block Merge (educational) | 보수적 상한 O(n²) | O(√n) | 안정 |
| [위키 제자리 병합 정렬 · 개선형](https://oyueo-mm.github.io/SortLab/#/sort/wikiStyle) | Wiki-Inspired Constant-Space Rotation Merge (educational) | 보수적 상한 O(n²) | O(1) | 안정 |
| [파워 정렬](https://oyueo-mm.github.io/SortLab/#/sort/powerSort) | PowerSort (run-power merge) | O(n log n) | O(n) | 안정 |
| [제곱근 버퍼 정렬](https://oyueo-mm.github.io/SortLab/#/sort/sqrtSort) | Sqrt-Buffer Sort (educational) | 이 구현 O(n²) | O(√n) | 안정 |

</details>

<details>
<summary><b>네트워크</b> 6가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [시어 정렬](https://oyueo-mm.github.io/SortLab/#/sort/shearSort) | Shear Sort (sequential snake-grid) | 순차 구현 최악 O(n² log n) | O(1) |  |
| [컬럼 정렬](https://oyueo-mm.github.io/SortLab/#/sort/columnSort) | Column-wise Sort and Merge (educational Columnsort adaptation) | O(n²) 이 구현 상한 | O(n) |  |
| [비토닉 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bitonic) | Bitonic Sort | O(n log² n) | O(log n) |  |
| [홀짝 병합 네트워크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/oddEvenMerge) | Odd-Even Merge Sort | O(n log² n) | O(log n) |  |
| [보스-넬슨 네트워크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/boseNelson) | Bose–Nelson Sorting Network | O(n log² n) | O(log n) |  |
| [페어와이즈 네트워크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/pairwiseNetwork) | Pairwise Compare Network (educational) | O(n²) | O(1) | 안정 |

</details>

<details>
<summary><b>이색</b> 10가지</summary>

| 정렬 | 영어 이름 | 평균 시간 | 추가 메모리 | 같은 값의 순서 |
| :-- | :-- | :-- | :-- | :-- |
| [랭크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/rankSort) | Rank Sort (stable index ranking) | O(n²) | O(n) | 안정 |
| [사이클 정렬](https://oyueo-mm.github.io/SortLab/#/sort/cycle) | Cycle Sort | O(n²) | O(1) |  |
| [팬케이크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/pancake) | Pancake Sort | O(n²) | O(1) |  |
| [원형 정렬](https://oyueo-mm.github.io/SortLab/#/sort/circle) | Circle Sort | O(n log² n)~O(n²) | O(log n) |  |
| [패이션스 정렬](https://oyueo-mm.github.io/SortLab/#/sort/patience) | Patience Sort | 이 구현: O(n²) | O(n) |  |
| [스트랜드 정렬](https://oyueo-mm.github.io/SortLab/#/sort/strand) | Strand Sort | O(n²) | O(n) | 안정 |
| [스투지 정렬](https://oyueo-mm.github.io/SortLab/#/sort/stooge) | Stooge Sort | O(n^2.71) | O(log n) |  |
| [비드 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bead) | Bead Sort | 구현 방식에 따라 다름 | O(n + k) |  |
| [보고 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bogo) | Bogo Sort | O(n·n!) | O(1) |  |
| [포드-존슨 정렬](https://oyueo-mm.github.io/SortLab/#/sort/fordJohnson) | Ford–Johnson Merge-Insertion Sort | O(n log n) | O(n) |  |

</details>

<details>
<summary><b>패러디·실험</b> 14가지</summary>

| 정렬 | 영어 이름 | 정렬이 되나 |
| :-- | :-- | :-- |
| [스탈린 정렬](https://oyueo-mm.github.io/SortLab/#/sort/stalin) | Stalin Sort | 값을 지우거나 바꿈 |
| [타노스 정렬](https://oyueo-mm.github.io/SortLab/#/sort/thanos) | Thanos Sort | 값을 지우거나 바꿈 |
| [사회주의 정렬](https://oyueo-mm.github.io/SortLab/#/sort/socialism) | Socialism Sort (SortLab parody) | 값을 지우거나 바꿈 |
| [자본주의 정렬](https://oyueo-mm.github.io/SortLab/#/sort/capitalism) | Capitalism Sort (SortLab parody) | 실제로 정렬함 |
| [수면 정렬](https://oyueo-mm.github.io/SortLab/#/sort/sleep) | Sleep Sort (simulated) | 실제로 정렬함 |
| [보조 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bozo) | Bozo Sort | 실제로 정렬함 |
| [기적 정렬](https://oyueo-mm.github.io/SortLab/#/sort/miracle) | Miracle Sort | 끝나지 않을 수 있음 |
| [양자 보고 정렬](https://oyueo-mm.github.io/SortLab/#/sort/quantumBogo) | Quantum Bogo Sort (simulation) | 실제로 정렬함 |
| [슬로 정렬](https://oyueo-mm.github.io/SortLab/#/sort/slow) | Slowsort | 실제로 정렬함 |
| [보고보고 정렬](https://oyueo-mm.github.io/SortLab/#/sort/bogobogo) | Bogobogo Sort (bounded simulation) | 끝나지 않을 수 있음 |
| [실리 정렬](https://oyueo-mm.github.io/SortLab/#/sort/sillySort) | Silly Sort | 실제로 정렬함 |
| [번트 팬케이크 정렬](https://oyueo-mm.github.io/SortLab/#/sort/burntPancake) | Burnt Pancake Sort (signed-orientation demo) | 실제로 정렬함 |
| [어닐링 정렬](https://oyueo-mm.github.io/SortLab/#/sort/annealingSort) | Annealing Sort (bounded educational simulation) | 끝나지 않을 수 있음 |
| [스핀더보틀 정렬](https://oyueo-mm.github.io/SortLab/#/sort/spinBottle) | Spin-the-bottle Sort (bounded simulation) | 끝나지 않을 수 있음 |

</details>

## 시뮬레이터

<a href="https://oyueo-mm.github.io/SortLab/#/sort/quickHoare">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/simulator-dark.webp" />
  <img src="docs/readme/simulator-light.webp" width="100%" alt="퀵 정렬을 막대로 재생하는 화면. 아래쪽 재생 막대가 곧 정렬 전체의 무늬다" />
</picture>
</a>

재생 막대가 곧 그 정렬의 무늬입니다. 전체 과정을 먼저 기록해 두기 때문에 끌어서 어느 순간으로든 갈 수 있고, 처음까지 한 단계씩 되돌릴 수 있습니다.

| | |
| :-- | :-- |
| **배열** | 5개부터 10,000개까지, 일곱 가지 형태. `5, 3, 8, 1`처럼 직접 적을 수도 있고 그 배열은 주소에 담겨 그대로 공유됩니다 |
| **표현** | 막대, 점, 원형, 이미지. 색은 세 가지 |
| **이미지** | 명화와 사진 7점이나 내 사진을 세로 조각(최대 2,048개) 또는 타일(최대 128×128)로 섞고 정렬로 되돌립니다. 사진은 기기 밖으로 나가지 않습니다 |
| **소리** | 값이 클수록 높은 소리가 납니다. 음색 네 가지 |
| **저장** | 완성된 무늬를 2400×1600 PNG로 내려받습니다 |

| 키 | 동작 | 키 | 동작 |
| :-: | :-- | :-: | :-- |
| <kbd>Space</kbd> | 재생, 멈춤 | <kbd>Home</kbd> <kbd>End</kbd> | 처음, 끝 |
| <kbd>←</kbd> <kbd>→</kbd> | 한 단계씩 | <kbd>/</kbd> | 정렬 찾기 |

## 비교

<a href="https://oyueo-mm.github.io/SortLab/#/compare">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/compare-dark.webp" />
  <img src="docs/readme/compare-light.webp" width="100%" alt="버블, 퀵, 병합, 힙 정렬이 같은 배열을 동시에 정렬하는 화면. 아래쪽 띠의 길이가 걸린 단계 수다" />
</picture>
</a>

네 정렬이 같은 배열로 동시에 출발합니다. 아래 띠의 길이가 전체 단계 수라서, 재생하기 전부터 누가 얼마나 오래 걸리는지 보입니다.

무늬가 눈에 익었다면 [퀴즈](https://oyueo-mm.github.io/SortLab/#/quiz)에서 무늬만 보고 정렬을 맞혀 보세요.

## 직접 실행하기

설치할 패키지도 빌드도 없습니다. 정적 서버만 있으면 됩니다.

```bash
git clone https://github.com/oyueo-mm/SortLab.git
cd SortLab
python3 -m http.server 4173
```

http://localhost:4173 을 엽니다. 테스트에는 Node.js 22 이상이 필요하고, 브라우저 테스트는 Chrome이나 Chromium도 필요합니다.

```bash
npm test
npm run test:browser
```

## 어떻게 만들어졌나

정렬 함수는 화면을 모릅니다. 비교, 교환, 쓰기를 할 때마다 사건을 하나씩 내놓는 제너레이터일 뿐입니다. 엔진이 그 사건을 끝까지 기록하고, 나머지는 모두 이 기록을 읽습니다.

```mermaid
flowchart LR
  A["정렬 함수<br/>비교 · 교환 · 쓰기"] --> B["엔진<br/>전체 기록"]
  B --> C["무늬"]
  B --> D["막대 · 점 · 원 · 이미지"]
  B --> E["소리"]
  B --> F["단계 수 · 증가 곡선"]
```

| 위치 | 하는 일 |
| :-- | :-- |
| `src/algorithms.js`, `refined-core.js`, `extra-*.js` | 정렬 107가지 |
| `src/engine.js` | 기록, 앞뒤 이동, 무늬 표본 |
| `src/weave.js`, `timeline.js`, `visual.js`, `grid-view.js`, `image-sort.js` | 그리기 |
| `src/views/` | 홈, 도감, 시뮬레이터, 비교, 퀴즈 화면 |
| `src/descriptions.js`, `guide-notes.js` | 해설 |
| `tests/` | 정렬 결과, 기록, 증가율, 검색, 화면 검사 |

새 정렬을 더하려면 제너레이터 함수를 쓰고 `algorithms.js`에 등록한 뒤 `descriptions.js`와 `guide-notes.js`에 해설을 더하면 됩니다. 무늬는 저절로 생깁니다.

`main`에 올라간 커밋은 테스트를 통과하면 GitHub Pages로 배포됩니다.

## 알아 두기

- **교육용 구현입니다.** 단계 수는 실제 실행 시간이 아닙니다. 캐시, SIMD, 병렬 처리로 빨라지는 정렬(BlockQuicksort, Quadsort, Fluxsort, Crumsort, IPS⁴o, Blitsort)은 순차 구현으로 원리만 옮겼고, PDQ, Grail, Wiki 정렬도 원본 라이브러리의 이식이 아닙니다.
- **이름과 다른 부분이 있습니다.** 컬럼 정렬은 정식 8단계 Columnsort가 아니며, 버스트 정렬과 문자열 3방향 기수 퀵 정렬은 숫자를 자릿수 문자열로 바꿔 씁니다.
- **느린 정렬은 배열이 작아집니다.** O(n²) 정렬은 대체로 2,000개, 보고 정렬은 5개까지입니다. 일부 네트워크 정렬은 길이를 2의 거듭제곱으로 맞춥니다.
- **사진은** 10MB, 4,000만 픽셀까지 열 수 있고 새로고침하면 사라집니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 이미지 정렬에 쓰는 작품의 출처와 이용 조건은 [SOURCES.md](assets/art/SOURCES.md)에 있습니다. 글꼴 Pretendard는 [SIL Open Font License](assets/font/LICENSE.txt)를 따릅니다.
