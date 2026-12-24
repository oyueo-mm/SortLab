import { geometryDescriptions } from './geometry-metadata.js';
import { additionalDescriptions } from './extended-metadata.js';
// Concise Korean explanations are intentionally shown only when a card is opened.
export const algorithmDescriptions = {
  librarySort: {
    summary: '삽입을 위한 빈 칸을 남겨 값을 배치한다.',
    detail:
      '중간 공간을 사용하는 Library Sort 교육용 시뮬레이션으로, 재배치되는 정렬 구간을 보여준다.',
  },
  pairInsertion: {
    summary: '원소 두 개를 묶어 삽입한다.',
    detail: '먼저 쌍을 정리한 뒤 이미 정렬된 구간으로 차례로 삽입한다.',
  },
  doubleInsertion: {
    summary: '양쪽 끝에서 원소를 번갈아 가져와 삽입한다.',
    detail: '정렬된 보조 배열의 양쪽 입력을 사용한 교육용 이중 삽입 변형이다.',
  },
  median3Quick: {
    summary: '세 후보의 중앙값을 피벗으로 선택한다.',
    detail: '퀵 정렬에서 나쁜 피벗을 선택할 가능성을 줄이는 대표적인 기법이다.',
  },
  randomQuick: {
    summary: '재현 가능한 의사난수로 피벗을 선택한다.',
    detail: '퀵 정렬의 입력 의존성을 줄이기 위해 피벗 위치를 바꾼다.',
  },
  stableQuick: {
    summary: '작음·같음·큼을 안정적으로 분리한다.',
    detail: '추가 메모리를 사용해 동일한 값들의 상대적 순서를 유지하는 퀵 정렬이다.',
  },
  pdqSort: {
    summary: '작은 구간은 삽입, 깊은 분할은 힙으로 처리한다.',
    detail:
      'PDQSort의 적응적 분할 취지를 보여주는 교육용 변형이며 원본 라이브러리 구현과 동일하지 않다.',
  },
  naturalMerge: {
    summary: '이미 정렬된 연속 구간을 찾아 병합한다.',
    detail: '정렬된 데이터에서 작은 수의 병합만으로 작업을 끝낼 수 있다.',
  },
  threeWayMerge: {
    summary: '배열을 세 구간으로 분할해 병합한다.',
    detail: '이진 병합 정렬과 달리 세 부분 배열의 최솟값을 차례로 선택한다.',
  },
  inplaceMerge: {
    summary: '보조 배열 없이 회전과 밀기로 병합한다.',
    detail: '추가 공간을 줄이지만 단순 구현은 최악의 경우 O(n²)의 시간이 든다.',
  },
  dropMerge: {
    summary: '증가하는 부분은 유지하고 어긋난 값은 분리한다.',
    detail: '분리된 값을 정렬한 뒤 원래 유지된 부분과 병합한다.',
  },
  weakHeap: {
    summary: '약한 힙의 구별 조상 관계를 사용한다.',
    detail: '일반 이진 힙보다 비교를 줄일 수 있는 비트 방향 기반 힙 정렬이다.',
  },
  cartesianTree: {
    summary: '카르테시안 트리에서 작은 원소부터 추출한다.',
    detail: '트리의 부모는 자식보다 작고, 중위 순회가 원래 입력 순서를 보존한다.',
  },
  smoothStyle: {
    summary: '정렬 여부를 우선 검사하는 적응형 힙 정렬이다.',
    detail: '레오나르도 힙을 완전 구현한 Smoothsort가 아닌 교육용 적응형 힙 변형이다.',
  },
  americanFlag: {
    summary: '상위 자리부터 제자리 버킷으로 분할한다.',
    detail: 'MSD 기수 정렬의 제자리 순열 방식으로 버킷을 완성한다.',
  },
  flashSort: {
    summary: '값의 범위에 따라 먼저 재배치한 후 삽입 정렬한다.',
    detail: 'Flashsort의 분류 단계에서 착안한 교육용 분포 변형이다.',
  },
  proxmapSort: {
    summary: '값을 예상 위치의 슬롯에 맵핑한다.',
    detail: '충돌한 값은 슬롯 내부에서 정렬하고 마지막에 합친다.',
  },
  interpolationSort: {
    summary: '보간 위치에 따라 여러 구간에 분배한다.',
    detail: '값의 분포를 이용해 분할하고 각 구간을 재정렬한다.',
  },
  grailStyle: {
    summary: '작은 블록을 먼저 정렬해 제자리 병합한다.',
    detail: '정식 GrailSort 구현이 아닌 제자리 블록 병합을 설명하기 위한 교육용 변형이다.',
  },
  wikiStyle: {
    summary: '병합 도중 블록을 회전시켜 제자리를 찾는다.',
    detail: '정식 WikiSort 구현이 아닌 회전 병합 교육용 변형이다.',
  },
  powerSort: {
    summary: '정렬된 구간의 병합 우선순위를 계산한다.',
    detail: '인접 run의 위치 관계를 이용해 균형 잡힌 병합 순서를 선택한다.',
  },
  sqrtSort: {
    summary: '제곱근 크기의 작업 단위로 병합한다.',
    detail: '제곱근 블록을 활용한 교육용 버퍼 병합 변형이다.',
  },
  boseNelson: {
    summary: '재귀적으로 고정된 비교 네트워크를 만든다.',
    detail: '데이터 값에 의존하지 않는 비교·교환 순서로 정렬한다.',
  },
  pairwiseNetwork: {
    summary: '홀짝 단계마다 이웃한 쌍을 비교한다.',
    detail: '페어와이즈 비교 네트워크 교육용 변형이며 고전적인 최적화 네트워크 구현은 아니다.',
  },
  fordJohnson: {
    summary: '쌍의 큰 값들을 정렬하고 작은 값을 삽입한다.',
    detail: 'Jacobsthal 순서를 활용해 이진 삽입 비교 횟수를 줄이려는 병합-삽입 정렬이다.',
  },
  bubble: {
    summary: '이웃한 두 값을 비교하며 큰 값을 오른쪽으로 밀어낸다.',
    detail: '교환이 연속으로 일어나 물방울이 올라가는 듯한 움직임을 보인다.',
  },
  selection: {
    summary: '남은 구간의 최솟값을 찾아 맨 앞에 놓는다.',
    detail: '교환 횟수는 적지만 비교 횟수는 대체로 일정하다.',
  },
  insertion: {
    summary: '카드를 정리하듯 앞쪽 정렬 구간에 값을 끼워 넣는다.',
    detail: '거의 정렬된 데이터에서 빠르게 움직이는 안정 정렬이다.',
  },
  binaryInsertion: {
    summary: '삽입 위치를 이진 탐색으로 찾는다.',
    detail: '비교는 줄일 수 있어도 실제 값을 밀어 넣는 비용은 남는다.',
  },
  cocktail: {
    summary: '앞에서 뒤로, 뒤에서 앞으로 번갈아 훑는다.',
    detail: '양방향 버블 정렬이라고 볼 수 있다.',
  },
  comb: {
    summary: '멀리 떨어진 값부터 비교하고 간격을 줄인다.',
    detail: '버블 정렬에서 멀리 떨어진 작은 값이 느리게 이동하는 문제를 줄인다.',
  },
  gnome: {
    summary: '제자리에 있는지 확인하면서 앞뒤로 이동한다.',
    detail: '순서가 맞지 않으면 한 칸 뒤로 돌아가는 단순한 정렬이다.',
  },
  oddEven: {
    summary: '홀수 위치와 짝수 위치의 이웃 쌍을 교대로 정리한다.',
    detail: '여러 쌍을 동시에 비교하기 좋은 구조다.',
  },
  shell: {
    summary: '간격이 먼 원소를 먼저 정리하고 간격을 줄인다.',
    detail: '삽입 정렬을 여러 간격으로 반복해 이동 효율을 높인다.',
  },
  quickLomuto: {
    summary: '마지막 값을 피벗으로 삼아 좌우로 분할한다.',
    detail: '피벗보다 작은 값을 앞으로 모으고 양쪽 부분 배열을 재귀 정렬한다.',
  },
  quickHoare: {
    summary: '두 포인터를 반대쪽에서 이동시켜 분할한다.',
    detail: '중간값을 기준으로 양쪽을 나누는 호어 분할을 사용한다.',
  },
  heap: {
    summary: '가장 큰 값을 힙에서 꺼내 배열 끝에 둔다.',
    detail: '힙 구조를 유지하며 정렬된 뒤쪽 구간을 늘린다.',
  },
  merge: {
    summary: '절반씩 나눈 뒤 정렬된 부분들을 합친다.',
    detail: '임시 공간을 사용해 안정적인 병합을 수행한다.',
  },
  tree: {
    summary: '값을 이진 탐색 트리에 넣고 순서대로 꺼낸다.',
    detail: '트리의 모양에 따라 실행 성능이 달라진다.',
  },
  cycle: {
    summary: '각 값이 최종적으로 가야 할 위치를 찾아 이동한다.',
    detail: '쓰기 횟수를 줄이는 것이 특징이지만 비교가 많이 발생한다.',
  },
  pancake: {
    summary: '접두 구간을 뒤집어 가장 큰 값을 제자리로 옮긴다.',
    detail: '팬케이크 더미를 뒤집듯 앞부분 전체를 반전한다.',
  },
  counting: {
    summary: '값별 등장 횟수를 세어 다시 배열에 쓴다.',
    detail: '값의 범위가 작은 정수 데이터에 알맞다.',
  },
  radixLsd: {
    summary: '일의 자리부터 큰 자리까지 차례대로 정리한다.',
    detail: '각 자리의 버킷을 통과시키면서 순서를 완성한다.',
  },
  radixMsd: {
    summary: '가장 큰 자리부터 버킷으로 나눠 정리한다.',
    detail: '상위 자리로 먼저 분할한 후 각 구간을 세부 정렬한다.',
  },
  bucket: {
    summary: '값의 범위에 따라 버킷으로 나누고 합친다.',
    detail: '값이 고르게 분포할수록 효과적일 수 있다.',
  },
  pigeonhole: {
    summary: '값마다 준비한 칸에 넣고 순서대로 꺼낸다.',
    detail: '키 값의 범위가 작을 때 적용하는 분포 기반 정렬이다.',
  },
  timsort: {
    summary: '이미 정렬된 구간을 찾아 삽입·병합한다.',
    detail: '현실 데이터의 부분적인 정렬 상태를 활용하는 하이브리드 방식이다.',
  },
  introsort: {
    summary: '퀵 정렬을 진행하다 깊어지면 힙 정렬로 전환한다.',
    detail: '최악의 경우 지나치게 느려지는 상황을 막는 하이브리드 방식이다.',
  },
  dualPivotQuick: {
    summary: '피벗 두 개를 이용해 배열을 세 구간으로 나눈다.',
    detail: '단일 피벗 퀵 정렬과 다른 분할 패턴을 볼 수 있다.',
  },
  bottomUpMerge: {
    summary: '길이 1부터 시작해 정렬 구간을 점점 합친다.',
    detail: '재귀 없이 반복문으로 실행하는 병합 정렬이다.',
  },
  bitonic: {
    summary: '오름·내림 구간을 만들어 병합하는 정렬 네트워크다.',
    detail: '이 구현은 입력 길이를 2의 거듭제곱으로 맞춘다.',
  },
  stooge: {
    summary: '앞의 2/3, 뒤의 2/3, 앞의 2/3을 반복 정렬한다.',
    detail: '정확하지만 놀랄 만큼 비효율적인 재귀 정렬이다.',
  },
  bogo: {
    summary: '될 때까지 무작위로 섞어 본다.',
    detail: '정렬은 맞지만 평균적으로 엄청난 시도가 필요하므로 입력을 제한한다.',
  },
  strand: {
    summary: '증가하는 부분 수열을 추출해 결과에 병합한다.',
    detail: '원본에서 한 줄씩 뽑아 합치며 정렬 구간을 확장한다.',
  },
  bead: {
    summary: '구슬을 중력으로 떨어뜨리는 모습에 비유한 정렬이다.',
    detail: '양의 정수 데이터를 열별 구슬 개수로 처리한다.',
  },
  exchange: {
    summary: '모든 위치를 비교해 잘못된 순서를 직접 교환한다.',
    detail: '단순한 비교·교환 패턴을 보여주는 이차 시간 정렬이다.',
  },
  doubleSelection: {
    summary: '최솟값과 최댓값을 한 번에 양 끝으로 보낸다.',
    detail: '선택 정렬을 양방향으로 수행하는 변형이다.',
  },
  bingo: {
    summary: '같은 최솟값들을 한꺼번에 앞쪽으로 모은다.',
    detail: '중복 값이 많은 배열에서 독특한 이동 패턴이 나타난다.',
  },
  circle: {
    summary: '양 끝의 값을 비교하면서 안쪽으로 좁혀 간다.',
    detail: '재귀적인 원형 비교를 반복해 전체를 정리한다.',
  },
  oddEvenMerge: {
    summary: '정렬 네트워크에서 홀짝 인덱스를 병합한다.',
    detail: '비교 순서가 입력값과 무관하며 길이는 2의 거듭제곱을 사용한다.',
  },
  patience: {
    summary: '값을 카드 더미에 쌓고 작은 값부터 꺼낸다.',
    detail: '패이션스 카드 게임에서 착안한 정렬. 이 데모는 추출에 선형 탐색을 쓴다.',
  },
  tournament: {
    summary: '토너먼트 대진표에서 최솟값을 반복 선발한다.',
    detail: '우승 값을 뽑을 때마다 트리를 갱신해 다음 값을 찾는다.',
  },
  threeWayQuick: {
    summary: '피벗보다 작음·같음·큼으로 세 구간을 만든다.',
    detail: '중복 값이 많은 입력에서 불필요한 분할을 줄인다.',
  },
  binaryQuick: {
    summary: '숫자의 비트를 위에서 아래로 검사하며 분할한다.',
    detail: '정수값의 비트 패턴을 이용하는 기수 교환 방식이다.',
  },
  blockInsertion: {
    summary: '작은 블록을 삽입 정렬한 뒤 단계적으로 병합한다.',
    detail: '작은 입력에 강한 삽입과 큰 구간을 다루는 병합을 결합한 교육용 변형이다.',
  },
  stalin: {
    summary: '규칙을 어기는 값은 정렬하지 않고 제거한다.',
    detail:
      '유명한 인터넷 패러디. 오름차순 부분 수열만 남으므로 입력 원소가 사라져 정상 정렬이 아니다.',
  },
  thanos: {
    summary: '정렬되지 않았다면 값의 절반을 무작위로 지운다.',
    detail: '패러디 정렬. 값이 사라지며 데이터의 원본 보존 조건을 충족하지 않는다.',
  },
  socialism: {
    summary: '모든 막대가 같은 높이를 갖도록 평균값으로 바꾼다.',
    detail: 'SortLab에서 만든 패러디 규칙이다. 숫자를 변경하므로 정상 정렬이 아니다.',
  },
  capitalism: {
    summary: '가장 큰 값이 좋은 자리를 차지하도록 끝으로 보낸다.',
    detail:
      'SortLab에서 만든 패러디 규칙이다. 최댓값을 반복 선정하며 실제로는 오름차순 정렬이 완성된다.',
  },
  sleep: {
    summary: '숫자가 작을수록 먼저 깨어난다고 가정한다.',
    detail: '실제 타이머나 스레드를 쓰지 않고 시간순 출력을 재현한 시뮬레이션이다.',
  },
  bozo: {
    summary: '아무 두 원소나 바꾸고 정렬됐는지 다시 살핀다.',
    detail: '무작위 교환을 반복하는 실제 비효율 정렬. 입력 크기와 시도 횟수를 제한한다.',
  },
  miracle: {
    summary: '아무것도 바꾸지 않고 기적이 일어나길 기다린다.',
    detail: '유명한 패러디. 이미 정렬된 경우를 제외하면 일정 횟수 검사 후 실패를 표시한다.',
  },
  quantumBogo: {
    summary: '정렬된 우주만 관측한다고 가정한다.',
    detail: '진짜 양자 컴퓨터가 아니다. 정렬된 결과를 미리 계산해 보여주는 연출이다.',
  },
  slow: {
    summary: '일부러 비효율적인 재귀 과정을 반복한다.',
    detail: 'Slowsort는 실제로 값을 보존해 정렬하지만 매우 느리므로 작은 입력만 사용한다.',
  },
};

Object.assign(algorithmDescriptions, additionalDescriptions);

Object.assign(algorithmDescriptions, geometryDescriptions);
