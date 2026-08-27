// ==========================================
// 1. 앱 상태 (State)
// ==========================================
// js/app.js 상단
const AppState = {
  isLoggedIn: false, // 💡 로그인 팝업 테스트를 위해 false로 설정
  loadedPages: new Set(['home']),
  kakaoChatUrl: 'https://open.kakao.com/o/sq4iwsKid',
  weatherApiKey: '211b3405726e3d593dfece0fd4365750', // 윈저 날씨
  city: 'Windsor,CA',
  exchangeApiUrl: 'https://open.er-api.com/v6/latest/CAD' // CAD 기준 환율 API 주소
};

// 페이지 ID <-> 탭 인덱스 매핑
const PAGE_INDEX_MAP = { home: 0, market: 1, jobs: 2, board: 3, mypage: 4 };

// 회원가입 검증 상태 관리 변수
let isNicknameChecked = false;
let isEmailVerified = false;

// 1) 닉네임 중복확인
function checkNicknameDuplicate() {
  const nicknameInput = document.getElementById('signup-nickname');
  if (!nicknameInput || !nicknameInput.value.trim()) {
    alert('닉네임을 입력해 주세요.');
    return;
  }

  // TODO: 실제 백엔드 API 연동 위치
  isNicknameChecked = true;
  alert('사용 가능한 닉네임입니다.');
}

// 2) 이메일 인증번호 발송
function sendEmailVerification() {
  const emailInput = document.getElementById('signup-email');
  const email = emailInput ? emailInput.value.trim() : '';

  if (!email) {
    alert('이메일을 입력해 주세요.');
    return;
  }

  // 1) 인증번호 입력 그룹 가져오기
  const codeGroup = document.getElementById('verify-code-group');
  if (codeGroup) {
    // 숨겨진 인증번호 입력칸 노출
    codeGroup.style.display = 'block';
  }

  // TODO: 추후 Supabase / 이메일 발송 API 연동 위치
  alert(`${email}(으)로 인증번호 6자리가 발송되었습니다.`);
}

// 3) 이메일 인증번호 확인
function confirmEmailVerification() {
  const codeInput = document.getElementById('signup-verify-code');
  const code = codeInput ? codeInput.value.trim() : '';

  if (!code) {
    alert('인증번호를 입력해 주세요.');
    return;
  }

  // TODO: 추후 실제 인증번호 일치 여부 검증
  isEmailVerified = true;
  alert('이메일 인증이 완료되었습니다!');
}

// 4) 회원가입 제출 처리 (검증 상태 확인 추가)
function handleSignup(event) {
  event.preventDefault();

  if (!isNicknameChecked) {
    alert('닉네임 중복확인을 진행해 주세요.');
    return;
  }

  if (!isEmailVerified) {
    alert('이메일 인증을 완료해 주세요.');
    return;
  }

  alert('회원가입이 완료되었습니다! 로그인해 주세요.');
  
  // 상태 초기화 후 로그인 폼으로 전환
  isNicknameChecked = false;
  isEmailVerified = false;
  switchAuthForm('login');
}

// ==========================================
// 2. 동적 리소스 로더 (HTML & JS)
// ==========================================
async function loadPageResource(pageId) {
  if (AppState.loadedPages.has(pageId)) return;

  try {
    // 1) HTML 조각 로드
    const res = await fetch(`pages/${pageId}.html`);
    if (!res.ok) throw new Error(`HTML ${res.status}`);
    
    const html = await res.text();
    const container = document.getElementById(`page-${pageId}`);
    if (container) container.innerHTML = html;

    // 2) 페이지 전용 JS 동적 로드 (파일이 없어도 에러 무시)
    await loadScript(`js/pages/${pageId}.js`).catch(() => {
      // 페이지 전용 JS 파일이 없어도 앱 동작에 영향 없음
    });

    AppState.loadedPages.add(pageId);
  } catch (error) {
    console.error(`[Load Error] ${pageId}:`, error);
  }
}

// Dynamic Script Loader
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

// ==========================================
// 3. UI 렌더링 및 페이지 전환
// ==========================================
async function switchPage(pageId) {
  await loadPageResource(pageId);

  // 1) 페이지 활성화
  document.querySelectorAll('.page').forEach(page => {
    page.classList.toggle('active', page.id === `page-${pageId}`);
  });

  // 2) 하단 탭 활성화
  const navItems = document.querySelectorAll('.bottom-nav .nav-item');
  const targetIndex = PAGE_INDEX_MAP[pageId];
  
  navItems.forEach((item, index) => {
    item.classList.toggle('active', index === targetIndex);
  });

  // 3) 글쓰기 플로팅 버튼(FAB) 노출 제어
  const fabBtn = document.querySelector('.fab-btn');
  if (fabBtn) {
    const isHidePage = ['home', 'mypage'].includes(pageId);
    fabBtn.style.display = (AppState.isLoggedIn && !isHidePage) ? 'flex' : 'none';
  }

  window.scrollTo(0, 0);
}

// 💡 마이페이지 접근 통합 제어 함수 (헤더 아이콘 & 하단 탭 공용)
function navigateToMyPage() {
  if (AppState.isLoggedIn) {
    switchPage('mypage');
  } else {
    openLoginModal();
  }
}

// ==========================================
// 로그인 모달 제어
// ==========================================
function openLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.style.display = 'flex';
}

function closeLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.style.display = 'none';
}

function handleLogin(event) {
  event.preventDefault();
  
  // 로그인 성공 시 상태 처리
  AppState.isLoggedIn = true;
  closeLoginModal();
  switchPage('mypage'); // 로그인 완료 후 마이페이지로 이동
}

// ==========================================
// 윈저 실시간 날씨 데이터 로더
// ==========================================
// 날씨 상태 코드(또는 메인 상태)에 따라 적절한 이모지를 반환하는 함수
function getWeatherIcon(iconCode) {
  // OpenWeatherMap의 icon코드 앞 2자리 숫자로 판단
  const code = iconCode.substring(0, 2);
  
  switch (code) {
    case '01': return '☀️'; // 맑음 (sky is clear)
    case '02': return '🌤️'; // 구름 조금 (few clouds)
    case '03': 
    case '04': return '☁️';  // 흐림 (broken/overcast clouds)
    case '09': 
    case '10': return '🌧️'; // 비 (rain)
    case '11': return '🌩️'; // 천둥번개 (thunderstorm)
    case '13': return '❄️'; // 눈 (snow)
    case '50': return '🌫️'; // 안개 (mist/fog)
    default: return '🌡️';
  }
}

// 윈저 실시간 날씨 데이터 로더
async function fetchWindsorWeather() {
  const weatherContainer = document.querySelector('#weather-info');
  if (!weatherContainer) return;

  const iconEl = weatherContainer.querySelector('.info-icon');
  const textEl = weatherContainer.querySelector('.info-text');

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${AppState.city}&appid=${AppState.weatherApiKey}&units=metric&lang=kr`;
    const res = await fetch(url);
    
    if (!res.ok) throw new Error('API 응답 에러');

    const data = await res.json();
    const temp = Math.round(data.main.temp); // 현재 기온
    const description = data.weather[0].description; // 날씨 묘사 (예: 맑음, 가벼운 비)
    const iconCode = data.weather[0].icon; // 예: 01d, 10n 등

    // 1) 동적 아이콘 적용
    if (iconEl) iconEl.textContent = getWeatherIcon(iconCode);

    // 2) 기온 및 텍스트 적용
    if (textEl) textEl.innerHTML = `윈저 <strong>${temp}°C</strong> (${description})`;

  } catch (error) {
    console.error('[Weather API Error]:', error);
    // 키 활성화 대기 중이거나 로드 실패 시
    if (iconEl) iconEl.textContent = '🌡️';
    if (textEl) textEl.innerHTML = `윈저 <strong>--°C</strong> (불러오는 중)`;
  }
}

// ==========================================
// 실시간 CAD/KRW 환율 데이터 로더
// ==========================================
async function fetchExchangeRate() {
  const exchangeEl = document.querySelector('#exchange-info .info-text');
  if (!exchangeEl) return;

  try {
    const res = await fetch(AppState.exchangeApiUrl);
    if (!res.ok) throw new Error('환율 API 응답 실패');

    const data = await res.json();
    
    // 캐나다 달러(CAD) 기준 원화(KRW) 환율
    const krwRate = data.rates.KRW.toFixed(2);
    const formattedRate = Number(krwRate).toLocaleString();

    // UI 동적 반영
    exchangeEl.innerHTML = `CAD <strong>${formattedRate}원</strong>`;

  } catch (error) {
    console.error('[Exchange API Error]:', error);
    // API 연결 실패 시 기본 안내 메시지
    exchangeEl.innerHTML = `CAD <strong>1,012.50원</strong> (점검중)`;
  }
}

// ==========================================
// 카카오톡 오픈채팅 이동
// ==========================================
function openKakaoChat() {
  if (!AppState.kakaoChatUrl || AppState.kakaoChatUrl.includes('your_id')) {
    alert('오픈채팅 링크가 아직 설정되지 않았습니다.');
    return;
  }
  // 새 창(모바일에서는 카카오톡 앱)으로 링크 열기
  window.open(AppState.kakaoChatUrl, '_blank');
}

// ==========================================
// 4. 이벤트 바인딩 & 초기화
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // 이벤트 위임: 하단 탭 바 클릭 제어
  const navItems = document.querySelectorAll('.bottom-nav .nav-item');
  const pageKeys = ['home', 'market', 'jobs', 'board', 'mypage'];

  navItems.forEach((item, index) => {
    item.addEventListener('click', () => switchPage(pageKeys[index]));
  });

  // 초기 페이지 진입
  switchPage('home');
  fetchWindsorWeather();  // 💡 앱 시작 시 실시간 날씨 호출
  fetchExchangeRate();    // 💡 실시간 환율 불러오기 실행
});


// 모달 내부 폼 전환 함수 ('login' | 'signup' | 'reset')
function switchAuthForm(formType) {
  // 1) 기존 활성화된 폼 숨기기
  document.querySelectorAll('.auth-form').forEach(form => {
    form.classList.remove('active');
  });

  // 2) 대상 폼만 보이기 (auth-reset-form 호출)
  const targetForm = document.getElementById(`auth-${formType}-form`);
  if (targetForm) {
    targetForm.classList.add('active');
  }
}

