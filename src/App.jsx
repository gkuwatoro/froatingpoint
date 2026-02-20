import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, CheckCircle, HelpCircle, Trophy, Play, RotateCcw, Lightbulb, GraduationCap, XCircle, ArrowDown } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('learn');

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 selection:bg-blue-200">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-center mb-8">
          <div className="bg-white p-1 rounded-full shadow-sm flex gap-1">
            <button
              onClick={() => setActiveTab('learn')}
              className={`px-6 py-2 rounded-full font-bold transition-colors ${
                activeTab === 'learn' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              学ぶモード
            </button>
            <button
              onClick={() => setActiveTab('quiz')}
              className={`px-6 py-2 rounded-full font-bold transition-colors ${
                activeTab === 'quiz' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              チャレンジモード
            </button>
          </div>
        </div>

        {activeTab === 'learn' ? <LearnMode /> : <QuizMode />}
      </main>
    </div>
  );
}

const Header = () => (
  <header className="bg-white border-b border-slate-200 py-4 px-6 sticky top-0 z-10">
    <div className="max-w-4xl mx-auto flex items-center gap-3">
      <div className="bg-blue-600 p-2 rounded-lg">
        <GraduationCap className="w-6 h-6 text-white" />
      </div>
      <div>
        <h1 className="text-xl font-bold text-slate-800">浮動小数点コンバーター</h1>
        <p className="text-xs text-slate-500 font-medium">10進数から浮動小数点への「小数点の引っ越し」をマスターしよう！</p>
      </div>
    </div>
  </header>
);

// --- 学ぶモードコンポーネント ---
const LearnMode = () => {
  const [step, setStep] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [error, setError] = useState('');
  
  // 2進数の配列状態: [{ id: 'one-0', val: '1' }, { id: 'dot', val: '.' }, ...]
  const [binaryArray, setBinaryArray] = useState([]);
  const [shiftCount, setShiftCount] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const intervalRef = useRef(null);

  // 10進数 -> 2進数変換ロジック
  const handleStart = () => {
    const num = parseFloat(inputVal);
    if (isNaN(num) || num === 0) {
      setError('0以外の数字を入力してね！');
      return;
    }
    setError('');
    
    const absNum = Math.abs(num);
    let intPart = Math.floor(absNum);
    let fracPart = absNum - intPart;
    let intBin = intPart.toString(2);
    let fracBin = '';
    
    let count = 0;
    while (fracPart > 0 && count < 30) { // 32ビット用に30桁まで計算
      fracPart *= 2;
      if (fracPart >= 1) {
        fracBin += '1';
        fracPart -= 1;
      } else {
        fracBin += '0';
      }
      count++;
    }
    if (fracBin === '') fracBin = '0';
    
    const binStr = `${intBin}.${fracBin}`;
    
    // 配列化（アニメーションのため一意のIDを付与）
    let oCount = 0;
    let zCount = 0;
    const initArr = binStr.split('').map(char => {
      if (char === '.') return { id: 'dot', val: '.' };
      if (char === '1') return { id: `one-${oCount++}`, val: '1' };
      return { id: `zero-${zCount++}`, val: '0' };
    });
    
    setBinaryArray(initArr);
    setShiftCount(0);
    setStep(1);
  };

  // 小数点の移動アニメーションロジック
  const moveDot = () => {
    setBinaryArray(prev => {
      const dotIdx = prev.findIndex(c => c.val === '.');
      const firstOneIdx = prev.findIndex(c => c.val === '1');
      
      const newArr = [...prev];
      
      if (dotIdx > firstOneIdx + 1) {
        // 左へ移動
        [newArr[dotIdx], newArr[dotIdx - 1]] = [newArr[dotIdx - 1], newArr[dotIdx]];
        setShiftCount(c => c + 1);
      } else if (dotIdx < firstOneIdx) {
        // 右へ移動
        [newArr[dotIdx], newArr[dotIdx + 1]] = [newArr[dotIdx + 1], newArr[dotIdx]];
        setShiftCount(c => c - 1);
        
        // 移動後に目標達成したかチェック
        const newDotIdx = newArr.findIndex(c => c.val === '.');
        const newFirstOneIdx = newArr.findIndex(c => c.val === '1');
        if (newDotIdx === newFirstOneIdx + 1) {
          clearInterval(intervalRef.current);
          setIsMoving(false);
        }
      } else {
        // 既に目標位置 (dotIdx === firstOneIdx + 1)
        clearInterval(intervalRef.current);
        setIsMoving(false);
        return prev;
      }
      return newArr;
    });
  };

  useEffect(() => {
    if (step === 3) {
      // 既に目標位置にいるかチェック
      const dotIdx = binaryArray.findIndex(c => c.val === '.');
      const firstOneIdx = binaryArray.findIndex(c => c.val === '1');
      if (dotIdx === firstOneIdx + 1) {
        setIsMoving(false);
      } else {
        setIsMoving(true);
        intervalRef.current = setInterval(moveDot, 800);
      }
    } else {
      clearInterval(intervalRef.current);
      setIsMoving(false);
    }
    return () => clearInterval(intervalRef.current);
  }, [step]);

  // 仮数部の取得
  const getMantissa = () => {
    const str = binaryArray.map(c => c.val).join('');
    return str.split('.')[1] || '0';
  };

  // 23ビットに合わせた仮数部を取得
  const getMantissa23 = () => {
    const mantissa = getMantissa();
    return mantissa.padEnd(23, '0').slice(0, 23);
  };

  // バイアス(127)を加算した指数部を8ビットの2進数で取得
  const getBiasedExponentBin = () => {
    return (shiftCount + 127).toString(2).padStart(8, '0');
  };

  // 符号ビットを取得
  const getSignBit = () => {
    const num = parseFloat(inputVal);
    return num < 0 ? '1' : '0';
  };

  const isFirstOne = (index) => {
    const firstOneIdx = binaryArray.findIndex(c => c.val === '1');
    return index === firstOneIdx;
  };

  // --- Step 1 用の解説データ計算 ---
  let intPartDec = '0';
  let fracPartDecVal = 0;
  let intPartBin = '0';
  let fracPartBin = '0';
  let fracSteps = [];

  if (step === 1) {
    const num = parseFloat(inputVal);
    const absNum = Math.abs(num);
    intPartDec = Math.floor(absNum).toString();
    fracPartDecVal = Number((absNum - Math.floor(absNum)).toFixed(10)); // 浮動小数点誤差対策
    
    const binStr = binaryArray.map(c => c.val).join('');
    [intPartBin, fracPartBin] = binStr.split('.');
    if (!fracPartBin) fracPartBin = '0';

    let currentRemain = fracPartDecVal;
    let currentWeight = 0.5;
    
    // 小数部分の桁数が少なくても、0.125（小数第3位）までは表示して学べるようにする
    let stepCount = Math.max(3, Math.min(fracPartBin.length, 5)); 
    
    for (let i = 0; i < stepCount; i++) {
      const bit = fracPartBin[i] || '0';
      const used = bit === '1';
      
      const remainBefore = Number(currentRemain.toFixed(5));
      const remainAfter = used ? Number((currentRemain - currentWeight).toFixed(5)) : remainBefore;

      fracSteps.push({
        weightDec: currentWeight,
        weightBin: '0.' + '0'.repeat(i) + '1',
        bit: bit,
        used: used,
        remainBefore: remainBefore,
        remainAfter: remainAfter
      });
      
      currentRemain = remainAfter;
      currentWeight /= 2;
    }
  }

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
      {/* プログレスバー */}
      {step > 0 && (
        <div className="flex w-full h-2 bg-slate-100">
          <motion.div 
            className="bg-blue-500 h-full"
            initial={{ width: 0 }}
            animate={{ width: `${(step / 6) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      )}

      <div className="p-8 md:p-12 min-h-[400px] flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex-1"
          >
            {/* --- Step 0: 入力 --- */}
            {step === 0 && (
              <div className="text-center space-y-8">
                <div className="bg-blue-50 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                  <Play className="w-10 h-10 text-blue-500 ml-1" />
                </div>
                <h2 className="text-3xl font-bold text-slate-800">変換する数字を入れよう！</h2>
                <p className="text-slate-500">まずは、10進数（普段使っている数字）を入力してね。</p>
                <div className="max-w-xs mx-auto space-y-4">
                  <input
                    type="number"
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    placeholder="例: 6.5"
                    className="w-full text-center text-3xl font-bold p-4 border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                  />
                  {error && <p className="text-red-500 font-bold text-sm animate-pulse">{error}</p>}
                  <button
                    onClick={handleStart}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-200"
                  >
                    変換スタート！ <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* --- Step 1: 変換 --- */}
            {step === 1 && (
              <div className="text-center space-y-8 animate-fade-in">
                <h2 className="text-2xl font-bold text-slate-800">ステップ1: 2進数に変換！</h2>
                <p className="text-slate-600">入力した <strong className="text-xl text-blue-600">{inputVal}</strong> を、整数部分と小数部分に分けて変換していくよ。</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8 text-left">
                  {/* 整数部パネル */}
                  <div className="bg-white border-2 border-slate-100 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                      <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-sm font-bold">整数部分</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-slate-700">{intPartDec}</span>
                      <ArrowRight className="text-slate-300 w-6 h-6" />
                      <span className="text-3xl font-mono font-bold text-blue-600">{intPartBin}</span>
                    </div>
                  </div>

                  {/* 小数部パネル */}
                  <div className="bg-white border-2 border-slate-100 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                      <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-sm font-bold">小数部分</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-slate-700">{fracPartDecVal}</span>
                      <ArrowRight className="text-slate-300 w-6 h-6" />
                      <span className="text-3xl font-mono font-bold text-blue-600">0.{fracPartBin.slice(0, 5)}{fracPartBin.length > 5 ? '...' : ''}</span>
                    </div>
                  </div>
                </div>

                {/* 小数部分の仕組みを解説 */}
                <div className="bg-blue-50/80 border border-blue-100 p-6 rounded-2xl text-left shadow-sm">
                  <div className="flex items-start gap-4">
                    <Lightbulb className="w-8 h-8 text-blue-500 flex-shrink-0 mt-1" />
                    <div className="w-full">
                      <p className="font-bold text-blue-800 text-lg">小数を2進数にするコツ！</p>
                      <p className="text-blue-900 mt-2 mb-4 leading-relaxed text-sm">
                        10進数の小数を2進数にするときは、<strong>決まった「基本ブロック」</strong>を組み合わせて（足し算して）作るんだ。<br/>
                        以下の3つを覚えておけば、大体の小数は簡単に変換できるよ！
                      </p>
                      
                      {/* 基本ブロックの対応表 */}
                      <div className="grid grid-cols-3 gap-3 mb-6">
                        <div className="bg-white border border-blue-200 rounded-xl p-3 text-center shadow-sm">
                          <div className="text-slate-500 text-[10px] md:text-xs font-bold mb-1">小数第1位</div>
                          <div className="font-bold text-slate-700 md:text-lg">0.5</div>
                          <ArrowDown className="w-4 h-4 mx-auto text-blue-300 my-1" />
                          <div className="font-mono font-bold text-blue-600 md:text-lg">0.1</div>
                        </div>
                        <div className="bg-white border border-blue-200 rounded-xl p-3 text-center shadow-sm">
                          <div className="text-slate-500 text-[10px] md:text-xs font-bold mb-1">小数第2位</div>
                          <div className="font-bold text-slate-700 md:text-lg">0.25</div>
                          <ArrowDown className="w-4 h-4 mx-auto text-blue-300 my-1" />
                          <div className="font-mono font-bold text-blue-600 md:text-lg">0.01</div>
                        </div>
                        <div className="bg-white border border-blue-200 rounded-xl p-3 text-center shadow-sm">
                          <div className="text-slate-500 text-[10px] md:text-xs font-bold mb-1">小数第3位</div>
                          <div className="font-bold text-slate-700 md:text-lg">0.125</div>
                          <ArrowDown className="w-4 h-4 mx-auto text-blue-300 my-1" />
                          <div className="font-mono font-bold text-blue-600 md:text-lg">0.001</div>
                        </div>
                      </div>

                      {fracPartDecVal > 0 ? (
                        <div className="bg-white p-5 rounded-xl border border-blue-200 overflow-x-auto">
                          <p className="text-sm font-bold text-slate-700 mb-4 border-b pb-2">
                            大きいブロックから順に「入るかな？」と引き算していくよ（今回は <span className="text-blue-600 text-lg">{fracPartDecVal}</span> を作ります）
                          </p>
                          <div className="space-y-3 font-mono text-sm md:text-base min-w-[500px]">
                            {fracSteps.map((step, i) => (
                              <div key={i} className={`flex items-center gap-3 p-3 rounded-lg border ${step.used ? 'bg-orange-50 border-orange-200' : 'bg-slate-50 border-slate-200'}`}>
                                <div className="w-24 text-right text-slate-500 text-sm">残り {Number(step.remainBefore).toString()}</div>
                                <ArrowRight className="w-4 h-4 text-slate-300" />
                                <div className="w-36 font-bold text-slate-700">[{step.weightDec}] は入る？</div>
                                <ArrowRight className="w-4 h-4 text-slate-300" />
                                <div className={`w-20 text-center font-bold text-lg rounded-md py-1 ${step.used ? 'text-orange-600 bg-orange-100' : 'text-slate-400 bg-slate-200'}`}>
                                  {step.used ? '〇 (1)' : '✕ (0)'}
                                </div>
                                <ArrowRight className="w-4 h-4 text-slate-300" />
                                <div className={`flex-1 text-xs md:text-sm font-bold ${step.used ? 'text-orange-700' : 'text-slate-400'}`}>
                                  {step.used 
                                    ? `使う！ (2進数: ${step.weightBin})` 
                                    : '入らない...'}
                                </div>
                              </div>
                            ))}
                            {fracSteps[fracSteps.length - 1].remainAfter > 0 && (
                              <div className="text-center text-slate-400 text-xs mt-3 bg-slate-50 py-2 rounded">
                                ...まだ残っている場合は、さらに半分(0.0625, 0.03125...)にして繰り返すよ！
                              </div>
                            )}
                          </div>

                          <div className="mt-6 pt-4 border-t-2 border-dashed border-blue-200 bg-blue-50/50 rounded-xl p-4">
                            <p className="text-slate-600 font-bold mb-3 text-center text-sm">使ったブロック（〇）を足し合わせると...</p>
                            <div className="flex flex-col md:flex-row justify-center items-center gap-4 font-mono font-bold text-lg">
                              <div className="text-slate-700 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                                {fracPartDecVal} = {fracSteps.filter(s => s.used).map(s => s.weightDec).join(' + ')}
                                {fracSteps[fracSteps.length - 1].remainAfter > 0 ? ' + ...' : ''}
                              </div>
                              <ArrowRight className="hidden md:block w-6 h-6 text-blue-400" />
                              <div className="text-blue-700 bg-blue-100 px-4 py-2 rounded-lg border border-blue-300 shadow-sm">
                                2進数: 0.{fracSteps.map(s => s.bit).join('')}
                                {fracSteps[fracSteps.length - 1].remainAfter > 0 ? '...' : ''}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white p-4 rounded-xl border border-blue-200 text-slate-500 text-sm font-bold text-center">
                          今回は小数部分がない（0）から、ここはスキップ！
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 合体結果 */}
                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-8 mt-8 shadow-inner text-center">
                  <p className="text-slate-500 font-bold mb-4">整数部と小数部を合体させて、2進数の完成！</p>
                  <div className="flex justify-center text-4xl md:text-5xl font-mono font-bold tracking-widest text-slate-700 break-all">
                    {binaryArray.map(char => char.val).join('')}
                  </div>
                </div>

                <div className="flex justify-between items-center mt-12">
                  <button onClick={() => setStep(0)} className="text-slate-500 hover:text-slate-800 font-bold flex items-center gap-2 px-4 py-2">
                    <ArrowLeft className="w-5 h-5" /> やり直す
                  </button>
                  <button onClick={() => setStep(2)} className="bg-blue-600 text-white font-bold py-3 px-8 rounded-xl flex items-center gap-2 hover:bg-blue-700 shadow-md transition-all">
                    次へ進む <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* --- Step 2: 注目 --- */}
            {step === 2 && (
              <div className="text-center space-y-8">
                <h2 className="text-2xl font-bold text-slate-800">ステップ2: 一番左の「1」を探せ！</h2>
                <p className="text-slate-600">浮動小数点を作るには、<strong className="text-blue-600">一番左にある「1」のすぐ後ろ</strong>に小数点を引っ越しさせる必要があるよ。</p>
                
                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-8 my-8 shadow-inner">
                  <div className="flex justify-center text-5xl md:text-6xl font-mono font-bold tracking-widest">
                    {binaryArray.map((char, index) => (
                      <span key={char.id} className={`${
                        isFirstOne(index) ? 'text-blue-600 bg-blue-100 px-2 rounded-lg' : 
                        char.val === '.' ? 'text-red-500 font-extrabold' : 'text-slate-400'
                      }`}>
                        {char.val}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex justify-center">
                     <span className="bg-blue-100 text-blue-800 text-sm font-bold px-4 py-2 rounded-full animate-bounce">
                       ここが一番左の「1」！
                     </span>
                  </div>
                </div>

                <div className="flex justify-between items-center mt-12">
                  <button onClick={() => setStep(1)} className="text-slate-500 hover:text-slate-800 font-bold flex items-center gap-2 px-4 py-2">
                    <ArrowLeft className="w-5 h-5" /> 戻る
                  </button>
                  <button onClick={() => setStep(3)} className="bg-blue-600 text-white font-bold py-3 px-8 rounded-xl flex items-center gap-2 hover:bg-blue-700 shadow-md transition-all">
                    引っ越し開始！ <Play className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* --- Step 3: 移動アニメーション --- */}
            {step === 3 && (
              <div className="text-center space-y-8">
                <h2 className="text-2xl font-bold text-slate-800">ステップ3: 小数点の引っ越し！</h2>
                <p className="text-slate-600">小数点がピョンピョン移動するよ。移動した回数を数えよう。</p>
                
                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-8 my-8 shadow-inner relative overflow-hidden">
                  <div className="flex justify-center text-5xl md:text-6xl font-mono font-bold space-x-1">
                    <AnimatePresence>
                      {binaryArray.map((char, index) => (
                        <motion.span
                          key={char.id}
                          layout
                          initial={{ opacity: 0, y: -20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ type: "spring", stiffness: 300, damping: 25 }}
                          className={`inline-block ${
                            char.val === '.' ? 'text-red-500 font-extrabold drop-shadow-md z-10' : 
                            isFirstOne(index) ? 'text-blue-600' : 'text-slate-700'
                          }`}
                        >
                          {char.val}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                  
                  <div className="mt-8 flex flex-col items-center gap-4">
                    <div className="bg-white px-8 py-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center gap-6 md:gap-8">
                      <div className="flex flex-col items-center md:border-r md:border-slate-200 md:pr-8">
                        <span className="text-slate-500 font-bold mb-1">移動した回数</span>
                        <span className={`text-3xl font-black ${shiftCount > 0 ? 'text-green-500' : shiftCount < 0 ? 'text-orange-500' : 'text-slate-700'}`}>
                          {shiftCount > 0 ? `左へ ${shiftCount}回` : shiftCount < 0 ? `右へ ${Math.abs(shiftCount)}回` : '0回'}
                        </span>
                      </div>
                      <div className="flex flex-col items-center md:pl-2">
                        <span className="text-slate-500 font-bold mb-2">指数部の変化</span>
                        <div className="text-2xl md:text-3xl font-mono font-bold text-slate-700 flex items-center gap-3 bg-slate-50 px-6 py-3 rounded-xl border border-slate-100">
                          <span>{binaryArray.map(c => c.val).join('')}</span>
                          <span className="text-slate-400 text-xl">×</span>
                          <span className="flex items-start text-4xl">
                            2<span className={`text-2xl mt-[-6px] ml-1 transition-colors duration-300 ${shiftCount !== 0 ? 'text-blue-600 font-black scale-110' : 'text-slate-600'}`}>{shiftCount}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center mt-12">
                  <button onClick={() => {
                    // Step2に戻る時は配列を初期化するため再計算
                    const num = parseFloat(inputVal);
                    const absNum = Math.abs(num);
                    let intPart = Math.floor(absNum);
                    let fracPart = absNum - intPart;
                    let intBin = intPart.toString(2);
                    let fracBin = '';
                    let count = 0;
                    while (fracPart > 0 && count < 30) {
                      fracPart *= 2;
                      fracBin += fracPart >= 1 ? '1' : '0';
                      if(fracPart >= 1) fracPart -= 1;
                      count++;
                    }
                    if (fracBin === '') fracBin = '0';
                    const binStr = `${intBin}.${fracBin}`;
                    let oCount = 0, zCount = 0;
                    setBinaryArray(binStr.split('').map(char => {
                      if (char === '.') return { id: 'dot', val: '.' };
                      if (char === '1') return { id: `one-${oCount++}`, val: '1' };
                      return { id: `zero-${zCount++}`, val: '0' };
                    }));
                    setStep(2);
                  }} className="text-slate-500 hover:text-slate-800 font-bold flex items-center gap-2 px-4 py-2">
                    <ArrowLeft className="w-5 h-5" /> もう一度見る
                  </button>
                  <button 
                    onClick={() => setStep(4)} 
                    disabled={isMoving}
                    className={`font-bold py-3 px-8 rounded-xl flex items-center gap-2 shadow-md transition-all ${
                      isMoving ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                  >
                    {isMoving ? '引っ越し中...' : '完成形を見る！'} <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* --- Step 4: 完成 --- */}
            {step === 4 && (
              <div className="text-center space-y-6 animate-fade-in">
                <div className="inline-flex items-center justify-center bg-green-100 text-green-700 px-4 py-1 rounded-full text-sm font-bold mb-2">
                  <CheckCircle className="w-4 h-4 mr-2" /> 変換完了
                </div>
                <h2 className="text-3xl font-bold text-slate-800">これが浮動小数点の正体！</h2>
                
                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-6 shadow-inner">
                  <div className="flex justify-center items-end space-x-6">
                    {/* 指数部 */}
                    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }} className="flex flex-col items-center">
                      <div className="bg-blue-100 border-2 border-blue-300 text-blue-800 px-6 py-4 rounded-xl font-bold text-3xl shadow-sm relative">
                        {shiftCount}
                        <div className="absolute -top-3 -right-3 bg-white rounded-full p-1 shadow-sm">
                          <Lightbulb className="w-4 h-4 text-blue-500" />
                        </div>
                      </div>
                      <span className="text-base font-bold text-blue-600 mt-3 bg-blue-50 px-3 py-1 rounded-full">指数部</span>
                      <span className="text-xs text-slate-500 mt-1">（移動した回数）</span>
                    </motion.div>
                    
                    <span className="text-4xl font-light text-slate-300 pb-8">/</span>
                    
                    {/* 仮数部 */}
                    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4 }} className="flex flex-col items-center">
                      <div className="bg-purple-100 border-2 border-purple-300 text-purple-800 px-6 py-4 rounded-xl font-mono font-bold text-3xl tracking-widest shadow-sm">
                        {getMantissa()}
                      </div>
                      <span className="text-base font-bold text-purple-600 mt-3 bg-purple-50 px-3 py-1 rounded-full">仮数部</span>
                      <span className="text-xs text-slate-500 mt-1">（小数点より右の数字）</span>
                    </motion.div>
                  </div>
                  <p className="mt-6 text-slate-600 font-medium leading-loose">
                    <span className="font-mono bg-slate-200 px-2 py-1 rounded inline-flex items-center">
                      1.{getMantissa()} × 2<sup className="ml-0.5 font-bold">{shiftCount}</sup>
                    </span> という形に整理されたね！
                  </p>
                </div>

                {/* 教育的解説ボックス */}
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }} className="bg-blue-50/80 border border-blue-100 p-5 rounded-2xl flex items-start gap-4 text-left shadow-sm">
                  <HelpCircle className="w-8 h-8 text-blue-500 flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-bold text-blue-800 text-lg">なぜわざわざ「引っ越し」するの？</p>
                    <p className="text-blue-900 mt-2 leading-relaxed">
                      コンピュータの保存する箱（メモリ）は大きさが決まっているんだ。だから、一番上の「1」を先頭に固定して、<strong>隙間なく数字を詰めるため</strong>だよ！<br/>
                      先頭が必ず「1」になるってルールにすれば、その「1」は保存しなくてもよくなるから、さらに1桁多く保存できるという裏ワザもあるんだ（ケチケチ作戦！）。
                    </p>
                  </div>
                </motion.div>

                <div className="pt-4 flex flex-col md:flex-row justify-center items-center gap-4">
                  <button onClick={() => setStep(0)} className="text-slate-500 hover:text-slate-800 font-bold px-4 py-3 flex items-center gap-2 transition-all">
                    <RotateCcw className="w-5 h-5" /> 最初からやり直す
                  </button>
                  <button onClick={() => setStep(5)} className="bg-blue-600 text-white font-bold py-3 px-8 rounded-xl flex items-center gap-2 hover:bg-blue-700 shadow-md transition-all">
                    指数部を2進数にする！ <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* --- Step 5: 指数部のバイアス加算 --- */}
            {step === 5 && (
              <div className="text-center space-y-8 animate-fade-in">
                <h2 className="text-2xl font-bold text-slate-800">ステップ5: 指数部に「ゲタ」を履かせる！</h2>
                <p className="text-slate-600">コンピュータはマイナスの指数もプラスの数として扱えるように、<strong>127を足してから</strong>2進数にするよ。</p>
                
                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-8 my-8 shadow-inner">
                  <div className="flex justify-center items-center space-x-4 md:space-x-8 text-2xl md:text-3xl font-bold text-slate-700">
                    <div className="flex flex-col items-center">
                      <span className="text-blue-600">{shiftCount}</span>
                      <span className="text-sm text-slate-500 mt-2">移動回数</span>
                    </div>
                    <span>+</span>
                    <div className="flex flex-col items-center">
                      <span className="text-orange-500">127</span>
                      <span className="text-sm text-slate-500 mt-2">ゲタ(バイアス)</span>
                    </div>
                    <span>=</span>
                    <div className="flex flex-col items-center">
                      <span className="text-green-600 bg-green-100 px-4 py-2 rounded-xl">{shiftCount + 127}</span>
                      <span className="text-sm text-slate-500 mt-2">実際の指数部</span>
                    </div>
                  </div>

                  <div className="mt-8 pt-8 border-t border-slate-200">
                    <p className="text-slate-600 font-medium mb-4">これを8桁の2進数に変換すると...</p>
                    <div className="inline-block bg-blue-100 border-2 border-blue-300 text-blue-800 px-8 py-4 rounded-xl font-mono font-bold text-4xl tracking-[0.2em] shadow-sm">
                      {getBiasedExponentBin()}
                    </div>
                  </div>
                </div>

                {/* Tips & 解説ボックス */}
                <div className="space-y-6 text-left">
                  {/* なぜ127を足すの？ */}
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="bg-orange-50/80 border border-orange-100 p-6 rounded-2xl shadow-sm">
                    <div className="flex items-start gap-4 mb-4">
                      <HelpCircle className="w-8 h-8 text-orange-500 flex-shrink-0 mt-1" />
                      <div>
                        <p className="font-bold text-orange-800 text-lg">なぜ「127」を足すの？</p>
                        <p className="text-orange-900 mt-2 leading-relaxed">
                          指数には「マイナス」もあるよね。でも、コンピュータでマイナスを扱うのは少し面倒なんだ。<br/>
                          そこで、<strong>「127」を基準の「0」として、全体をプラスの方向にずらす</strong>工夫をしているよ（これをバイアスと呼ぶ）。<br/>
                          こうすれば、マイナスの指数も「ただの正の数」として簡単に保存や大きさの比較ができるようになるんだ！
                        </p>
                      </div>
                    </div>
                    {/* 視覚化マップ */}
                    <div className="bg-white p-5 rounded-xl border border-orange-200 overflow-x-auto mt-4">
                      <div className="flex justify-center items-center min-w-max gap-3 text-center text-sm font-mono relative">
                        <div className="text-slate-300 font-black px-2 text-2xl">...</div>
                        {[-2, -1, 0, 1, 2].map(num => (
                          <div key={num} className={`flex flex-col items-center w-24 p-3 rounded-xl ${num === 0 ? 'bg-orange-100 border-2 border-orange-400 shadow-md relative transform scale-110 z-10' : 'bg-slate-50 border border-slate-200'}`}>
                            {num === 0 && <span className="absolute -top-3 bg-orange-500 text-white text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap">ここが基準！</span>}
                            <span className="text-slate-500 font-bold mb-2">指数: {num > 0 ? `+${num}` : num}</span>
                            <div className="text-slate-300 my-1"><ArrowDown className={`w-5 h-5 ${num === 0 ? 'text-orange-400' : ''}`} /></div>
                            <span className={`font-bold mt-2 ${num === 0 ? 'text-orange-600 text-2xl' : 'text-slate-700 text-lg'}`}>{num + 127}</span>
                          </div>
                        ))}
                        <div className="text-slate-300 font-black px-2 text-2xl">...</div>
                      </div>
                    </div>
                  </motion.div>

                  {/* 2進数変換の裏ワザ！ */}
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="bg-green-50/80 border border-green-100 p-6 rounded-2xl shadow-sm">
                    <div className="flex items-start gap-4">
                      <Lightbulb className="w-8 h-8 text-green-500 flex-shrink-0 mt-1" />
                      <div className="w-full">
                        <p className="font-bold text-green-800 text-lg">2進数変換の裏ワザ！</p>
                        <p className="text-green-900 mt-2 leading-relaxed mb-6">
                          10進数の <strong>128</strong> は、2進数でちょうど <strong>10000000</strong> になるんだ。<br/>
                          このキリのいい数字をスタート地点にして考えると、足し算・引き算だけで簡単に2進数が作れるよ！
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="bg-white p-4 rounded-xl border-2 border-green-400 text-center relative shadow-sm">
                            <span className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-green-500 text-white text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap">基本の形</span>
                            <span className="font-bold text-slate-700 text-xl">128</span>
                            <div className="text-slate-300 my-2"><ArrowDown className="w-5 h-5 mx-auto text-green-400" /></div>
                            <span className="font-mono font-bold text-green-700 text-lg tracking-wider">10000000</span>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-slate-200 text-center relative">
                            <span className="text-xs text-blue-500 font-bold block mb-1">1足す (+1)</span>
                            <span className="font-bold text-slate-700 text-xl">129</span>
                            <div className="text-slate-300 my-2"><ArrowDown className="w-5 h-5 mx-auto" /></div>
                            <span className="font-mono font-bold text-blue-600 text-lg tracking-wider">10000001</span>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-slate-200 text-center relative">
                            <span className="text-xs text-red-500 font-bold block mb-1">2引く (-2)</span>
                            <span className="font-bold text-slate-700 text-xl">126</span>
                            <div className="text-slate-300 my-2"><ArrowDown className="w-5 h-5 mx-auto" /></div>
                            <span className="font-mono font-bold text-red-500 text-lg tracking-wider">01111110</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>

                <div className="flex justify-between items-center mt-12">
                  <button onClick={() => setStep(4)} className="text-slate-500 hover:text-slate-800 font-bold flex items-center gap-2 px-4 py-2">
                    <ArrowLeft className="w-5 h-5" /> 戻る
                  </button>
                  <button onClick={() => setStep(6)} className="bg-purple-600 text-white font-bold py-3 px-8 rounded-xl flex items-center gap-2 hover:bg-purple-700 shadow-md transition-all">
                    いよいよ32ビット合体！ <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* --- Step 6: 32ビット表示 --- */}
            {step === 6 && (
              <div className="text-center space-y-6 animate-fade-in">
                <div className="inline-flex items-center justify-center bg-purple-100 text-purple-700 px-4 py-1 rounded-full text-sm font-bold mb-2">
                  <Trophy className="w-4 h-4 mr-2" /> 最終形態
                </div>
                <h2 className="text-3xl font-bold text-slate-800">32ビット浮動小数点フォーマット完成！</h2>
                <p className="text-slate-600">今まで計算してきた３つのパーツを合体させると、32個の「0」と「1」の並びになるよ。</p>
                
                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-6 shadow-inner overflow-x-auto">
                  <div className="min-w-[750px] flex flex-col gap-4">

                    {/* 各パーツの振り返りカード */}
                    <div className="flex gap-4">
                      {/* 符号部 */}
                      <div className="flex-1 bg-red-50 p-4 rounded-xl border border-red-200 flex flex-col items-center justify-center text-center shadow-sm relative">
                        <span className="text-red-800 font-bold mb-2">符号部</span>
                        <span className="text-4xl font-mono font-bold text-red-600">{getSignBit()}</span>
                        <span className="text-[11px] text-red-600 mt-3 font-bold leading-relaxed">
                          入力した値が<br/>
                          <span className="bg-red-100 px-1 rounded inline-block mt-1">正なら「0」、負なら「1」</span>
                        </span>
                        <div className="absolute -bottom-5 text-red-300"><ArrowDown className="w-6 h-6" /></div>
                      </div>
                      
                      {/* 指数部 */}
                      <div className="flex-[1.5] bg-blue-50 p-4 rounded-xl border border-blue-200 flex flex-col items-center justify-center text-center shadow-sm relative">
                        <span className="text-blue-800 font-bold mb-2">指数部</span>
                        <span className="text-2xl font-mono font-bold text-blue-600 tracking-widest">{getBiasedExponentBin()}</span>
                        <span className="text-[11px] text-blue-600 mt-3 font-bold leading-relaxed">
                          移動回数({shiftCount}) + 127<br/>
                          の2進数
                        </span>
                        <div className="absolute -bottom-5 text-blue-300"><ArrowDown className="w-6 h-6" /></div>
                      </div>

                      {/* 仮数部 */}
                      <div className="flex-[2] bg-purple-50 p-4 rounded-xl border border-purple-200 flex flex-col items-center justify-center text-center shadow-sm relative">
                        <span className="text-purple-800 font-bold mb-2">仮数部</span>
                        <span className="text-xl font-mono font-bold text-purple-600 break-all">{getMantissa()}</span>
                        <span className="text-[11px] text-purple-600 mt-3 font-bold leading-relaxed">
                          先頭の「1.」を省いた残りの小数部分<br/>
                          (足りない部分は右側を0で埋めるよ)
                        </span>
                        <div className="absolute -bottom-5 text-purple-300"><ArrowDown className="w-6 h-6" /></div>
                      </div>
                    </div>

                    <div className="h-2"></div> {/* 矢印のためのスペース */}

                    {/* 32ビット合体帯 */}
                    <div className="flex flex-col gap-1 mt-2">
                      {/* ビットのブロック表示 */}
                      <div className="flex h-16 rounded-xl overflow-hidden shadow-sm border border-slate-300 font-mono text-xl md:text-2xl font-bold">
                        <div className="w-[5%] bg-red-100 border-r border-slate-300 flex items-center justify-center text-red-700">
                          {getSignBit()}
                        </div>
                        <div className="w-[25%] bg-blue-100 border-r border-slate-300 flex items-center justify-center text-blue-700 tracking-[0.2em]">
                          {getBiasedExponentBin()}
                        </div>
                        <div className="w-[70%] bg-purple-100 flex items-center justify-center text-purple-700 tracking-[0.1em] overflow-hidden px-2">
                          {getMantissa23()}
                        </div>
                      </div>
                      
                      {/* ビット数のラベル */}
                      <div className="flex text-xs text-slate-400 mt-1">
                        <div className="w-[5%] text-center">1bit</div>
                        <div className="w-[25%] text-center">8bit</div>
                        <div className="w-[70%] text-center">23bit (足りない部分は0埋め)</div>
                      </div>
                    </div>
                  </div>
                </div>

                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="bg-purple-50/80 border border-purple-100 p-5 rounded-2xl flex items-start gap-4 text-left shadow-sm mt-6">
                  <Lightbulb className="w-8 h-8 text-purple-500 flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-bold text-purple-800 text-lg">単精度浮動小数点数 (IEEE 754)</p>
                    <p className="text-purple-900 mt-2 leading-relaxed text-sm md:text-base">
                      これが世界中のコンピュータで使われている標準的なルールだよ。<br/>
                      ・<strong>符号ビット</strong>: 正なら「0」、負なら「1」。<br/>
                      ・<strong>指数部</strong>: 移動した回数に127を足した8ビット。<br/>
                      ・<strong>仮数部</strong>: 先頭の「1」を省いた残りの数字を左詰めで入れ、23ビットになるまで「0」で埋める。
                    </p>
                  </div>
                </motion.div>

                <div className="pt-6">
                  <button onClick={() => setStep(0)} className="bg-slate-800 text-white font-bold py-4 px-10 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-700 shadow-md transition-all mx-auto">
                    <RotateCcw className="w-5 h-5" /> 別の数字で試してみる
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

// --- チャレンジモードコンポーネント ---
const QuizMode = () => {
  const quizBank = [
    { dec: "6.5", bin: "110.1", shift: 2, correctLabel: "左に2回 (+2)" },
    { dec: "3.25", bin: "11.01", shift: 1, correctLabel: "左に1回 (+1)" },
    { dec: "0.25", bin: "0.01", shift: -2, correctLabel: "右に2回 (-2)" },
    { dec: "12.5", bin: "1100.1", shift: 3, correctLabel: "左に3回 (+3)" },
    { dec: "1.5", bin: "1.1", shift: 0, correctLabel: "移動しない (0)" },
    { dec: "0.125", bin: "0.001", shift: -3, correctLabel: "右に3回 (-3)" }
  ];

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);

  const startQuiz = () => {
    // ランダムに3問選ぶ
    const shuffled = [...quizBank].sort(() => 0.5 - Math.random()).slice(0, 3);
    
    // 各問題に選択肢を生成
    const questionsWithOptions = shuffled.map(q => {
      const optionsSet = new Set([q.shift]);
      while(optionsSet.size < 3) {
        // -3 から 4 の間でランダムなダミー選択肢
        const r = Math.floor(Math.random() * 8) - 3;
        optionsSet.add(r);
      }
      const options = Array.from(optionsSet).sort(() => 0.5 - Math.random()).map(val => ({
        val,
        label: val > 0 ? `左に${val}回 (+${val})` : val < 0 ? `右に${Math.abs(val)}回 (${val})` : "移動しない (0)"
      }));
      return { ...q, options };
    });

    setQuestions(questionsWithOptions);
    setCurrentIndex(0);
    setScore(0);
    setIsFinished(false);
    setSelectedAnswer(null);
    setIsCorrect(null);
  };

  useEffect(() => {
    startQuiz();
  }, []);

  const handleAnswer = (val) => {
    if (selectedAnswer !== null) return; // 二重クリック防止

    const currentQ = questions[currentIndex];
    setSelectedAnswer(val);
    const correct = val === currentQ.shift;
    setIsCorrect(correct);
    
    if (correct) setScore(s => s + 1);

    setTimeout(() => {
      if (currentIndex < 2) {
        setCurrentIndex(i => i + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
      } else {
        setIsFinished(true);
      }
    }, 1500);
  };

  if (questions.length === 0) return null;

  if (isFinished) {
    return (
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-12 text-center animate-fade-in">
        <div className="mb-6 relative inline-block">
          {score === 3 ? (
            <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring" }}>
              <Trophy className="w-32 h-32 text-yellow-400 mx-auto drop-shadow-lg" />
            </motion.div>
          ) : (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <GraduationCap className="w-32 h-32 text-indigo-400 mx-auto drop-shadow-md" />
            </motion.div>
          )}
        </div>
        
        <h2 className="text-3xl font-bold text-slate-800 mb-4">
          {score === 3 ? 'パーフェクト！マスター称号獲得！' : 'チャレンジ終了！'}
        </h2>
        <p className="text-xl text-slate-600 mb-8">
          3問中 <strong className="text-3xl text-indigo-600 mx-2">{score}</strong> 問正解！
        </p>
        
        <button onClick={startQuiz} className="bg-indigo-600 text-white font-bold py-4 px-10 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg mx-auto transition-transform hover:scale-105">
          <RotateCcw className="w-6 h-6" /> もう一度チャレンジ
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
      <div className="bg-indigo-50 px-8 py-4 flex justify-between items-center border-b border-indigo-100">
        <span className="font-bold text-indigo-800">問題 {currentIndex + 1} / 3</span>
        <span className="bg-white px-3 py-1 rounded-full text-sm font-bold text-indigo-600 shadow-sm">
          スコア: {score}
        </span>
      </div>

      <div className="p-8 md:p-12">
        <div className="text-center mb-10">
          <p className="text-lg text-slate-500 mb-2">10進数の <strong className="text-slate-800">{currentQ.dec}</strong></p>
          <div className="bg-slate-100 inline-block px-6 py-3 rounded-xl font-mono text-3xl font-bold text-slate-700 tracking-widest mb-6">
            {currentQ.bin}
          </div>
          <h3 className="text-2xl font-bold text-slate-800 leading-relaxed">
            この2進数を浮動小数点形式にするとき、<br/>
            小数点は何回引っ越しする？
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
          <AnimatePresence>
            {currentQ.options.map((opt, i) => {
              // ボタンのスタイルを状態によって変更
              let btnStyle = "bg-white border-2 border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50";
              let icon = null;
              
              if (selectedAnswer !== null) {
                if (opt.val === currentQ.shift) {
                  btnStyle = "bg-green-100 border-2 border-green-500 text-green-800 shadow-lg scale-105 z-10";
                  icon = <CheckCircle className="w-6 h-6 text-green-600" />;
                } else if (selectedAnswer === opt.val) {
                  btnStyle = "bg-red-50 border-2 border-red-300 text-red-500 opacity-80";
                  icon = <XCircle className="w-6 h-6 text-red-500" />;
                } else {
                  btnStyle = "bg-white border-2 border-slate-100 text-slate-400 opacity-50";
                }
              }

              return (
                <motion.button
                  key={i}
                  disabled={selectedAnswer !== null}
                  onClick={() => handleAnswer(opt.val)}
                  className={`relative p-6 rounded-2xl font-bold text-lg transition-all flex flex-col items-center justify-center gap-2 ${btnStyle}`}
                  whileHover={selectedAnswer === null ? { scale: 1.02, y: -2 } : {}}
                  whileTap={selectedAnswer === null ? { scale: 0.98 } : {}}
                >
                  {icon && <span className="absolute top-3 right-3">{icon}</span>}
                  {opt.label}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        {/* フィードバックメッセージ */}
        <div className="h-16 mt-8 flex items-center justify-center">
          {selectedAnswer !== null && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-2xl font-bold flex items-center gap-2 ${isCorrect ? 'text-green-600' : 'text-red-500'}`}
            >
              {isCorrect ? (
                <>大正解！ <CheckCircle className="w-8 h-8" /></>
              ) : (
                <>おしい！正解は「{currentQ.correctLabel}」だよ。</>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};