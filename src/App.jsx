import { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, 
  onAuthStateChanged, signOut, sendPasswordResetEmail
} from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';

// --- INJETOR DE DESIGN BLINDADO ---
if (typeof window !== 'undefined' && !document.getElementById('tailwind-cdn')) {
  const script = document.createElement('script');
  script.id = 'tailwind-cdn';
  script.src = 'https://cdn.tailwindcss.com';
  document.head.appendChild(script);
}

// --- CONFIGURAÇÃO FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyCURMY3Y2y-qniKeiQphVKs7-JkhADbFb4",
  authDomain: "financas-consciente.firebaseapp.com",
  projectId: "financas-consciente",
  storageBucket: "financas-consciente.firebasestorage.app",
  messagingSenderId: "774158860986",
  appId: "1:774158860986:web:24d6ed4585319d0f093883",
  measurementId: "G-5433J2FJZW"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'financas-app-id';

// --- BLINDAGEM MATEMÁTICA ---
const safeNumber = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  const parsed = parseFloat(String(val).replace(',', '.'));
  return isNaN(parsed) ? 0 : parsed;
};

const hojeLocal = new Date();
const hojeFormatado = `${hojeLocal.getFullYear()}-${String(hojeLocal.getMonth() + 1).padStart(2, '0')}-${String(hojeLocal.getDate()).padStart(2, '0')}`;

const gerarUltimos24Meses = () => {
  const meses = [];
  const hoje = new Date();
  for (let i = 0; i < 24; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    let nomeMes = d.toLocaleDateString('pt-BR', { month: 'long' });
    nomeMes = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
    meses.push({
      id: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `${nomeMes} ${d.getFullYear()}`
    });
  }
  return meses;
};
const MESES_HISTORICO = gerarUltimos24Meses();

const CATEGORIAS = ["Alimentação", "Transporte", "Moradia", "Estudos", "Vestuário", "Calçados", "Beleza", "Apps", "Outros"];
const EMOCOES = ["Neutro", "Ansiedade", "Tristeza", "Raiva", "Estresse", "Bem-estar", "Fome Emocional", "Tédio"];
const DICAS_EMOCIONAIS = {
  "Ansiedade": ["Faça 5 min de respiração profunda.", "Caminhe sem o celular."],
  "Tristeza": ["Ligue para um amigo.", "Assista algo que goste."],
  "Raiva": ["Atividade física.", "Regra: Zero decisões financeiras hoje."],
  "Estresse": ["Pausa nas redes sociais.", "Foque em UMA tarefa."],
  "Fome Emocional": ["Beba água e espere 15 min.", "Lanche saudável em casa."],
  "Tédio": ["Leia um livro.", "Inicie um projeto adiado."],
  "Bem-estar": ["Planeje investimentos futuros!", "Mande mensagem positiva a alguém."],
  "Neutro": ["Revise planilhas.", "Planeje o cardápio da semana."]
};

const ORCAMENTO_DEFAULT = {
  receitas: [{ id: 'r1', nome: 'Renda Principal', valor: '' }],
  fixas: [{ id: 'f1', nome: 'Aluguel / Condomínio', valor: '' }, { id: 'f2', nome: 'Água e Luz', valor: '' }],
  variaveis: [{ id: 'v1', nome: 'Supermercado', valor: '' }, { id: 'v2', nome: 'Lazer', valor: '' }]
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [authErrorMsg, setAuthErrorMsg] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formType, setFormType] = useState('transacao');
  
  const [emocaoCheckin, setEmocaoCheckin] = useState(''); 
  const [mesFiltro, setMesFiltro] = useState(MESES_HISTORICO[0].id);

  const [saldo, setSaldo] = useState(0);
  const [transacoes, setTransacoes] = useState([]);
  const [dividas, setDividas] = useState([]);
  const [metas, setMetas] = useState([]);
  const [orcamento, setOrcamento] = useState(ORCAMENTO_DEFAULT);

  const [novaTrans, setNovaTrans] = useState({ desc: '', valor: '', emo: 'Neutro', categoria: 'Outros', necess: 3, impulso: false, tipo: 'gasto', dataTrans: hojeFormatado });
  const [novaDivida, setNovaDivida] = useState({ credor: '', valorTotal: '', juros: '', parcela: '', numParcelas: '', diaVencimento: '' });
  const [novaMeta, setNovaMeta] = useState({ sonho: '', valorAlvo: '', valorAtual: '', dataAlvo: '' });

  const [showAporteModal, setShowAporteModal] = useState(false);
  const [metaSelecionada, setMetaSelecionada] = useState(null);
  const [valorAporte, setValorAporte] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAuthAction = async (e) => {
    e.preventDefault();
    setAuthErrorMsg('');
    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      setAuthErrorMsg('Credenciais incorretas ou erro de conexão.');
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      alert("⚠️ Por favor, digite seu e-mail no campo acima primeiro.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      alert("📧 E-mail de redefinição de senha enviado! Verifique sua caixa de entrada (e o spam).");
    } catch (error) {
      alert("⚠️ Erro: Verifique se o e-mail digitado está correto.");
    }
  };

  useEffect(() => {
    if (!user) return;
    const perfilRef = doc(db, 'artifacts', appId, 'users', user.uid, 'perfil', 'dados');
    const transacoesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'transacoes');
    const dividasRef = collection(db, 'artifacts', appId, 'users', user.uid, 'dividas');
    const metasRef = collection(db, 'artifacts', appId, 'users', user.uid, 'metas');
    const orcamentoRef = doc(db, 'artifacts', appId, 'users', user.uid, 'orcamento', 'mensal');

    const unsubPerfil = onSnapshot(perfilRef, (docSnap) => {
      if (docSnap.exists()) setSaldo(safeNumber(docSnap.data().saldo));
      else setSaldo(0);
    });

    const unsubTrans = onSnapshot(transacoesRef, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => b.timestamp - a.timestamp);
      setTransacoes(data);
    });

    const unsubDividas = onSnapshot(dividasRef, (snap) => {
      setDividas(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubMetas = onSnapshot(metasRef, (snap) => {
      setMetas(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubOrcamento = onSnapshot(orcamentoRef, (docSnap) => {
      if (docSnap.exists()) setOrcamento(docSnap.data());
      else setOrcamento(ORCAMENTO_DEFAULT);
    });

    return () => { unsubPerfil(); unsubTrans(); unsubDividas(); unsubMetas(); unsubOrcamento(); };
  }, [user]);

  const handleSaveData = async (e) => {
    e.preventDefault();
    if (!user) return;

    try {
      if (formType === 'transacao') {
        const valorPuro = safeNumber(novaTrans.valor);
        let novoSaldo = safeNumber(saldo);
        if (novaTrans.tipo === 'gasto') novoSaldo -= valorPuro;
        else novoSaldo += valorPuro;

        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'perfil', 'dados'), { saldo: novoSaldo }, { merge: true });

        const dataFonte = novaTrans.dataTrans ? String(novaTrans.dataTrans) : hojeFormatado;
        const [anoStr, mesStr, diaStr] = dataFonte.split('-');
        const mesAnoSeguro = `${anoStr}-${mesStr}`; 

        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transacoes'), {
          data: `${diaStr}/${mesStr}/${anoStr}`,
          mesAno: mesAnoSeguro, 
          timestamp: Date.now(),
          desc: novaTrans.desc || 'Registro Manual',
          valor: valorPuro,
          emo: novaTrans.emo || 'Neutro',
          categoria: novaTrans.tipo === 'gasto' ? (novaTrans.categoria || 'Outros') : 'Receita',
          impulso: Boolean(novaTrans.impulso),
          necess: safeNumber(novaTrans.necess) || 3,
          tipo: novaTrans.tipo || 'gasto'
        });
        setNovaTrans({ desc: '', valor: '', emo: 'Neutro', categoria: 'Outros', necess: 3, impulso: false, tipo: 'gasto', dataTrans: hojeFormatado });

      } else if (formType === 'divida') {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'dividas'), {
          credor: novaDivida.credor || 'Instituição',
          valorTotal: safeNumber(novaDivida.valorTotal),
          juros: safeNumber(novaDivida.juros),
          parcela: safeNumber(novaDivida.parcela),
          numParcelas: safeNumber(novaDivida.numParcelas) || 1,
          parcelasPagas: 0,
          diaVencimento: safeNumber(novaDivida.diaVencimento) || 10,
          timestamp: Date.now()
        });
        setNovaDivida({ credor: '', valorTotal: '', juros: '', parcela: '', numParcelas: '', diaVencimento: '' });

      } else if (formType === 'meta') {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'metas'), {
          sonho: novaMeta.sonho || 'Meta Estratégica',
          valorAlvo: safeNumber(novaMeta.valorAlvo),
          valorAtual: safeNumber(novaMeta.valorAtual) || 0,
          dataAlvo: novaMeta.dataAlvo,
          timestamp: Date.now()
        });
        setNovaMeta({ sonho: '', valorAlvo: '', valorAtual: '', dataAlvo: '' });
      }

      setShowAddModal(false);
      setActiveTab('dashboard');
      setTimeout(() => alert("✅ Concluído! Registro salvo com sucesso."), 300);

    } catch (error) {
      alert("⚠️ Erro de conexão ao salvar os dados.");
    }
  };

  const handleAportarMeta = async (e) => {
    e.preventDefault();
    const val = safeNumber(valorAporte);
    if(val === 0 || !metaSelecionada || !user) return; // Permite valor negativo para retirada!

    try {
      const novoValorMeta = Math.max(0, safeNumber(metaSelecionada.valorAtual) + val);
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'metas', metaSelecionada.id), { valorAtual: novoValorMeta });

      const isRetirada = val < 0;
      const absVal = Math.abs(val);

      const [anoStr, mesStr, diaStr] = hojeFormatado.split('-');
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transacoes'), {
        data: `${diaStr}/${mesStr}/${anoStr}`,
        mesAno: `${anoStr}-${mesStr}`,
        timestamp: Date.now(),
        desc: isRetirada ? `Retirada: ${metaSelecionada.sonho}` : `Aporte: ${metaSelecionada.sonho}`,
        valor: absVal,
        emo: isRetirada ? 'Neutro' : 'Bem-estar',
        impulso: false,
        necess: 5,
        tipo: isRetirada ? 'receita' : 'gasto' // Retirada volta como receita pro saldo geral
      });

      const novoSaldo = safeNumber(saldo) - val; // Matemática: Saldo - (-50) = Saldo + 50
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'perfil', 'dados'), { saldo: novoSaldo }, { merge: true });

      setShowAporteModal(false);
      setValorAporte('');
      setMetaSelecionada(null);
      setTimeout(() => alert(isRetirada ? "✅ Retirada efetuada! Valor voltou pro seu saldo." : "✅ Aporte contabilizado com sucesso!"), 300);
    } catch(err) {
      alert("⚠️ Falha ao registrar movimentação.");
    }
  };

  const handlePagarParcela = async (divida) => {
    if (!user) return;
    try {
      const parcelasPagasAtuais = safeNumber(divida.parcelasPagas);
      const valorDaParcela = safeNumber(divida.parcela);

      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'dividas', divida.id), {
        parcelasPagas: parcelasPagasAtuais + 1,
        valorTotal: Math.max(0, safeNumber(divida.valorTotal) - valorDaParcela)
      });

      const [anoStr, mesStr, diaStr] = hojeFormatado.split('-');
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transacoes'), {
        data: `${diaStr}/${mesStr}/${anoStr}`,
        mesAno: `${anoStr}-${mesStr}`,
        timestamp: Date.now(),
        desc: `Pgto Parcela ${parcelasPagasAtuais + 1}/${divida.numParcelas || '?'} - ${divida.credor}`,
        valor: valorDaParcela,
        emo: 'Neutro',
        impulso: false,
        necess: 5,
        tipo: 'gasto'
      });

      const novoSaldo = safeNumber(saldo) - valorDaParcela;
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'perfil', 'dados'), { saldo: novoSaldo }, { merge: true });
      alert('✅ Parcela paga e descontada do saldo principal com sucesso!');
    } catch(e) {
      alert('⚠️ Erro ao processar parcela.');
    }
  };

  const handleEstornarParcela = async (divida) => {
    if (!user) return;
    try {
      const parcelasPagasAtuais = safeNumber(divida.parcelasPagas);
      if (parcelasPagasAtuais <= 0) return;
      const valorDaParcela = safeNumber(divida.parcela);

      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'dividas', divida.id), {
        parcelasPagas: parcelasPagasAtuais - 1,
        valorTotal: safeNumber(divida.valorTotal) + valorDaParcela
      });

      const [anoStr, mesStr, diaStr] = hojeFormatado.split('-');
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transacoes'), {
        data: `${diaStr}/${mesStr}/${anoStr}`,
        mesAno: `${anoStr}-${mesStr}`,
        timestamp: Date.now(),
        desc: `Estorno Parcela ${parcelasPagasAtuais}/${divida.numParcelas || '?'} - ${divida.credor}`,
        valor: valorDaParcela,
        emo: 'Neutro',
        impulso: false,
        necess: 5,
        tipo: 'receita' // Volta pro saldo principal
      });

      const novoSaldo = safeNumber(saldo) + valorDaParcela;
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'perfil', 'dados'), { saldo: novoSaldo }, { merge: true });
      alert('✅ Parcela estornada! O dinheiro retornou ao seu saldo principal.');
    } catch(e) {
      alert('⚠️ Erro ao estornar parcela.');
    }
  };

  const processarMes = () => {
    let entradas = 0; let saidas = 0; const extrato = [];
    if (!mesFiltro) return { entradas: 0, saidas: 0, liquido: 0, extrato: [] };
    const [filtroAno, filtroMes] = mesFiltro.split('-');

    transacoes.forEach(t => {
      let tAno = null; let tMes = null;
      if (t.mesAno && typeof t.mesAno === 'string' && t.mesAno.includes('-')) {
        const partes = t.mesAno.split('-');
        tAno = partes[0]; tMes = partes[1].padStart(2, '0');
      } else if (t.data && typeof t.data === 'string' && t.data.includes('/')) {
        const partes = t.data.split('/');
        if (partes.length === 3) { tAno = partes[2]; tMes = partes[1].padStart(2, '0'); }
      }

      if (tAno === filtroAno && tMes === filtroMes) {
        extrato.push(t);
        const tipoLimpo = String(t.tipo).toLowerCase().trim();
        if (tipoLimpo === 'receita') entradas += safeNumber(t.valor);
        else saidas += safeNumber(t.valor);
      }
    });
    return { entradas, saidas, liquido: entradas - saidas, extrato };
  };

  if (loadingAuth) return <div className="min-h-screen bg-[#0f172a] flex items-center justify-center"><span className="text-4xl animate-pulse">🧠</span></div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl border border-slate-100 relative">
          <div className="text-center mb-8">
            <div className="bg-[#0f172a] w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg border border-[#800020]/20 text-3xl">💼</div>
            <h1 className="text-2xl font-bold text-[#0f172a]">Finanças Conscientes</h1>
            <p className="text-sm text-slate-500 mt-1">Acesso Estratégico</p>
          </div>
          <form onSubmit={handleAuthAction} className="space-y-4">
            {authErrorMsg && <div className="bg-slate-100 text-rose-600 text-sm p-3 rounded-xl border border-rose-200 text-center font-bold">{authErrorMsg}</div>}
            <div>
              <label className="text-xs text-slate-500 font-bold mb-1 block uppercase">E-mail</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#0f172a]" placeholder="seu@email.com" />
            </div>
            <div>
              <label className="text-xs text-slate-500 font-bold mb-1 block uppercase">Senha</label>
              <input type="password" required minLength="6" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#0f172a]" placeholder="••••••••" />
            </div>
            <button type="submit" className="w-full bg-[#0f172a] hover:bg-slate-800 text-yellow-500 font-bold py-4 rounded-xl shadow-lg mt-2 transition-colors">{isRegistering ? 'Criar Conta' : 'Acessar Painel'}</button>
          </form>
          <button type="button" onClick={handleResetPassword} className="text-sm text-slate-400 hover:text-[#0f172a] font-bold block mx-auto mt-5 transition-colors">
            Esqueci minha senha
          </button>
          <div className="mt-5 text-center border-t border-slate-100 pt-5">
            <button onClick={() => { setIsRegistering(!isRegistering); setAuthErrorMsg(''); }} className="text-sm text-slate-500 hover:text-[#0f172a] font-bold">
              {isRegistering ? 'Já possui conta? Entrar' : 'Novo por aqui? Cadastre-se'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { entradas, saidas, liquido, extrato } = processarMes();

  const gastosMes = extrato.filter(t => String(t.tipo).toLowerCase().trim() !== 'receita');
  const agruparGastos = (chave, padrao) => {
    const mapa = {};
    gastosMes.forEach(t => { const k = t[chave] || padrao; mapa[k] = (mapa[k] || 0) + safeNumber(t.valor); });
    return Object.entries(mapa).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);
  };
  const gastosPorCategoria = agruparGastos('categoria', 'Sem categoria');
  const gastosPorEmocao = agruparGastos('emo', 'Neutro');
  const renderBarras = (itens, cor) => (
    <div className="space-y-3">
      {itens.length === 0 ? <p className="text-sm text-slate-400 font-medium">Sem despesas neste mês.</p> : itens.map(item => {
        const pct = saidas > 0 ? (item.valor / saidas) * 100 : 0;
        return (
          <div key={item.nome}>
            <div className="flex justify-between text-sm font-bold text-slate-700 mb-1"><span>{item.nome}</span><span>R$ {item.valor.toFixed(2)} • {pct.toFixed(0)}%</span></div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${cor}`} style={{ width: `${Math.max(pct, 2)}%` }}></div></div>
          </div>
        );
      })}
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-6 pb-24 animate-in fade-in">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-black text-[#0f172a] tracking-tight">Painel Executivo</h1>
        <button onClick={() => signOut(auth)} className="text-slate-400 hover:text-[#800020] transition bg-white p-2 rounded-full shadow-sm text-lg">🚪</button>
      </div>
      <div className="bg-gradient-to-br from-[#0f172a] to-slate-800 p-6 rounded-3xl shadow-2xl relative overflow-hidden border border-slate-700">
        <p className="text-sm font-bold text-slate-300 uppercase tracking-widest mb-1 opacity-80">Caixa Geral</p>
        <p className="text-5xl font-black text-white mb-2 tracking-tight">R$ {saldo.toFixed(2)}</p>
      </div>
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
        <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">📊 Fluxo do Mês</h2>
          <select value={mesFiltro} onChange={(e) => setMesFiltro(e.target.value)} className="bg-slate-50 text-sm font-bold text-slate-800 py-1.5 px-3 rounded-lg border border-slate-200 focus:outline-none">
            {MESES_HISTORICO.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100/50">
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">⬆️ Entradas</p>
            <p className="text-2xl font-black text-emerald-900">R$ {entradas.toFixed(2)}</p>
          </div>
          <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100/50">
            <p className="text-xs font-bold text-rose-600 uppercase tracking-widest mb-1">⬇️ Saídas</p>
            <p className="text-2xl font-black text-rose-900">R$ {saidas.toFixed(2)}</p>
          </div>
        </div>
        <div className={`p-4 rounded-2xl border flex justify-between items-center ${liquido >= 0 ? 'bg-[#0f172a] border-slate-800' : 'bg-[#800020] border-rose-900'}`}>
          <span className="text-sm font-bold uppercase text-white opacity-80">Líquido</span>
          <p className="text-xl font-black text-white">{liquido >= 0 ? '+' : ''} R$ {liquido.toFixed(2)}</p>
        </div>
      </div>
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
        <h2 className="font-bold text-slate-800 flex items-center gap-2 mb-1">🧭 Para onde foi o dinheiro?</h2>
        <p className="text-xs text-slate-400 font-medium mb-4">Despesas do mês por categoria. Registros antigos sem categoria aparecem como “Sem categoria”.</p>
        {renderBarras(gastosPorCategoria, 'bg-[#0f172a]')}
      </div>
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
        <h2 className="font-bold text-slate-800 flex items-center gap-2 mb-1">❤️ Quanto cada emoção pesou?</h2>
        <p className="text-xs text-slate-400 font-medium mb-4">Despesas do mês pela emoção registrada na compra. Dinheiro também é comportamento.</p>
        {renderBarras(gastosPorEmocao, 'bg-[#800020]')}
      </div>
      <div>
        <h3 className="font-bold text-slate-800 tracking-wide mb-4 px-1 flex items-center gap-2">Extrato de Operações</h3>
        <div className="space-y-3">
          {extrato.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-300"><p className="text-slate-400 font-medium text-sm">Sem movimentações neste mês.</p></div>
          ) : (
            extrato.map(t => {
              const eReceita = String(t.tipo).toLowerCase().trim() === 'receita';
              return (
                <div key={t.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${eReceita ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                      {eReceita ? '⬆️' : t.impulso ? '🔥' : '💳'}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 text-sm leading-tight">{t.desc}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{t.data}{!eReceita && t.categoria ? ` • ${t.categoria}` : ''} {t.emo !== 'Neutro' && !eReceita ? `• ${t.emo}` : ''}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-black text-sm ${eReceita ? 'text-emerald-600' : 'text-slate-800'}`}>
                      {eReceita ? '+' : '-'} R$ {safeNumber(t.valor).toFixed(2)}
                    </p>
                    <button onClick={async () => {
                      if(window.confirm("Apagar permanentemente? O saldo será ajustado.")) {
                        await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transacoes', t.id));
                        const revert = eReceita ? -safeNumber(t.valor) : safeNumber(t.valor);
                        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'perfil', 'dados'), { saldo: safeNumber(saldo) + revert }, { merge: true });
                        alert('Registro excluído e saldo atualizado.');
                      }
                    }} className="text-slate-300 hover:text-rose-500 text-xs font-bold mt-1 uppercase block ml-auto">🗑️ Excluir</button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  const renderComportamento = () => (
    <div className="space-y-6 pb-24 animate-in fade-in">
      <div className="bg-[#800020] p-6 rounded-3xl text-white shadow-xl text-center">
        <div className="text-4xl mb-3">🧠</div>
        <h2 className="text-3xl font-black tracking-tight">Mente Financeira</h2>
        <p className="text-rose-100 text-sm mt-2 font-medium">Defesa contra compras impulsivas.</p>
      </div>
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
        <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2 text-lg">❤️ Check-in Emocional</h3>
        <p className="text-sm text-slate-500 mb-5 font-medium">Como você está se sentindo neste exato momento?</p>
        <select value={emocaoCheckin} onChange={e => setEmocaoCheckin(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#800020] mb-2 font-bold text-slate-700">
          <option value="">Selecione sua emoção...</option>
          {Object.keys(DICAS_EMOCIONAIS).map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        {emocaoCheckin && (
          <div className="mt-5 bg-rose-50 p-5 rounded-2xl border border-rose-100">
            <h4 className="font-black text-[#800020] text-sm mb-4 uppercase tracking-wider">Recomendações:</h4>
            <ul className="space-y-4">
              {DICAS_EMOCIONAIS[emocaoCheckin].map((dica, i) => (
                <li key={i} className="flex gap-3 items-start text-sm text-rose-900 font-medium">
                  <span>👉 {dica}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );

  const renderOrcamento = () => {
    const handleUpdate = (cat, id, field, val) => setOrcamento({ ...orcamento, [cat]: orcamento[cat].map(i => i.id === id ? { ...i, [field]: val } : i) });
    const handleAdd = (cat) => setOrcamento({ ...orcamento, [cat]: [...orcamento[cat], { id: Date.now().toString(), nome: '', valor: '' }] });
    const handleRemove = (cat, id) => setOrcamento({ ...orcamento, [cat]: orcamento[cat].filter(i => i.id !== id) });
    const salvarOrcamentoDB = async () => { if(user) { await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'orcamento', 'mensal'), orcamento); alert('✅ Orçamento salvo com sucesso!'); }};

    const somar = (cat) => orcamento[cat].reduce((acc, curr) => acc + safeNumber(curr.valor), 0);
    const totalReceitas = somar('receitas');
    const totalDespesas = somar('fixas') + somar('variaveis');
    const saldoProjetado = totalReceitas - totalDespesas;

    const renderSecao = (titulo, categoria, corBg, corBorder, corText, corBtn) => (
      <div className={`${corBg} p-5 rounded-3xl border ${corBorder}`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className={`font-black ${corText} text-sm uppercase tracking-widest`}>{titulo}</h3>
          <button onClick={() => handleAdd(categoria)} className={`${corBtn} p-2 rounded-xl text-xs font-bold`}>➕ Add</button>
        </div>
        <div className="space-y-2">
          {orcamento[categoria].map((item) => (
            <div key={item.id} className="flex gap-2 items-center bg-white p-2 rounded-xl shadow-sm border border-slate-100">
              <button onClick={() => handleRemove(categoria, item.id)} className="text-slate-300 hover:text-rose-500 px-2">❌</button>
              <input type="text" value={item.nome} onChange={e => handleUpdate(categoria, item.id, 'nome', e.target.value)} className="flex-1 bg-transparent text-sm focus:outline-none font-bold text-slate-700" placeholder="Nome" />
              <input type="number" step="0.01" value={item.valor} onChange={e => handleUpdate(categoria, item.id, 'valor', e.target.value)} className="w-24 text-right bg-slate-50 p-2 rounded-lg text-sm focus:outline-none font-black text-[#0f172a]" placeholder="0.00" />
            </div>
          ))}
        </div>
      </div>
    );

    return (
      <div className="space-y-6 pb-24 animate-in fade-in">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-2xl font-black text-[#0f172a] tracking-tight">Planejamento Base</h2>
          <button onClick={salvarOrcamentoDB} className="flex items-center gap-2 bg-[#0f172a] text-yellow-500 px-4 py-2.5 rounded-xl font-bold text-xs shadow-lg uppercase tracking-wider">✅ Gravar</button>
        </div>
        <div className="bg-[#0f172a] p-6 rounded-3xl shadow-xl border border-slate-800">
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Caixa Projetado</p>
          <p className={`text-4xl font-black tracking-tight mb-4 ${saldoProjetado >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>R$ {saldoProjetado.toFixed(2)}</p>
          <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Renda: R$ {totalReceitas.toFixed(2)}</span>
            <span>Custo: R$ {totalDespesas.toFixed(2)}</span>
          </div>
        </div>
        {renderSecao("Receitas", "receitas", "bg-emerald-50/50", "border-emerald-100", "text-emerald-900", "text-emerald-700 bg-emerald-100")}
        {renderSecao("Gastos Fixos", "fixas", "bg-slate-50/50", "border-slate-200", "text-slate-900", "text-slate-700 bg-slate-200")}
        {renderSecao("Gastos Variáveis", "variaveis", "bg-rose-50/50", "border-rose-100", "text-rose-900", "text-rose-700 bg-rose-100")}
      </div>
    );
  };

  const renderDividas = () => (
    <div className="space-y-6 pb-24 animate-in fade-in">
      <div className="bg-[#800020] p-6 rounded-3xl text-white shadow-xl text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <h2 className="text-3xl font-black tracking-tight">Dívidas & Passivos</h2>
        <p className="text-rose-100 text-sm mt-2 font-medium">Ataque a maior taxa de juros primeiro.</p>
      </div>
      <div className="space-y-4">
        {dividas.length === 0 ? (
          <p className="text-sm text-slate-500 font-medium text-center py-10 bg-white rounded-3xl border border-dashed border-slate-300">Nenhum empréstimo cadastrado.</p>
        ) : (
          dividas.sort((a,b) => b.juros - a.juros).map((d) => {
            const concluida = safeNumber(d.parcelasPagas) >= safeNumber(d.numParcelas) || safeNumber(d.valorTotal) <= 0;
            return (
              <div key={d.id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-2 h-full ${concluida ? 'bg-emerald-500' : 'bg-[#800020]'}`}></div>
                <div className="flex justify-between items-start mb-4 pl-3">
                  <div>
                    <h4 className="font-black text-lg text-[#0f172a]">{d.credor}</h4>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Vence dia {d.diaVencimento || 'N/A'}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-[#0f172a] block">R$ {safeNumber(d.valorTotal).toFixed(2)}</span>
                    <span className="text-xs font-bold text-[#800020] bg-rose-50 px-2 py-1 rounded-md mt-1 inline-block border border-rose-100">Juros: {safeNumber(d.juros)}%</span>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center pl-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Progresso</p>
                    <p className="font-bold text-slate-800">{safeNumber(d.parcelasPagas)} de {safeNumber(d.numParcelas)}</p>
                  </div>
                  
                  <div className="flex gap-2 items-center">
                    {!concluida ? (
                      <button onClick={() => handlePagarParcela(d)} className="bg-[#0f172a] hover:bg-slate-800 text-yellow-500 text-xs font-bold py-2.5 px-4 rounded-xl shadow-md uppercase tracking-wider transition-colors">
                        Pagar Parcela
                      </button>
                    ) : (
                      <span className="text-emerald-600 font-bold text-sm">✅ Quitado</span>
                    )}
                    
                    {/* BOTÃO DE ESTORNO */}
                    {safeNumber(d.parcelasPagas) > 0 && (
                      <button onClick={() => handleEstornarParcela(d)} className="bg-slate-200 hover:bg-slate-300 text-slate-600 font-bold p-2 px-3 rounded-xl shadow-sm transition-colors" title="Desfazer e estornar última parcela">
                        ↩️
                      </button>
                    )}
                  </div>
                  
                  <button onClick={async () => { if(window.confirm("Excluir empréstimo permanentemente?")) await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'dividas', d.id)); }} className="text-slate-300 hover:text-rose-500 ml-2">🗑️</button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  );

  const renderMetas = () => (
    <div className="space-y-6 pb-24 animate-in fade-in">
      <div className="bg-yellow-500 p-6 rounded-3xl text-[#0f172a] shadow-xl text-center">
        <div className="text-4xl mb-3">🎯</div>
        <h2 className="text-3xl font-black tracking-tight">Metas de Capital</h2>
        <p className="text-yellow-900 text-sm mt-2 font-medium">Construção de Patrimônio e Sonhos.</p>
      </div>
      {metas.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-10 bg-white rounded-3xl border border-dashed border-slate-300">Adicione sua primeira meta no botão (+).</p>
      ) : (
        metas.map(meta => {
          const percent = Math.min(100, Math.round((safeNumber(meta.valorAtual) / safeNumber(meta.valorAlvo)) * 100));
          const metaConcluida = safeNumber(meta.valorAtual) >= safeNumber(meta.valorAlvo);
          return (
            <div key={meta.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative">
              <button onClick={async () => { if(window.confirm("Apagar meta?")) await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'metas', meta.id)); }} className="absolute top-5 right-5 text-slate-300 hover:text-rose-500">🗑️</button>
              <div className="pr-8 mb-4">
                <h3 className="font-black text-xl text-[#0f172a]">{meta.sonho}</h3>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  <span className="text-emerald-600 font-bold">R$ {safeNumber(meta.valorAtual)}</span> <span className="text-xs">/ R$ {safeNumber(meta.valorAlvo)}</span>
                </p>
              </div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden shadow-inner">
                  <div className="bg-yellow-500 h-4 rounded-full transition-all duration-1000" style={{ width: `${percent}%` }}></div>
                </div>
                <span className="font-black text-[#0f172a] text-lg">{percent}%</span>
              </div>
              {!metaConcluida ? (
                <button onClick={() => { setMetaSelecionada(meta); setShowAporteModal(true); }} className="w-full bg-[#0f172a] hover:bg-slate-800 text-yellow-500 font-bold py-3.5 rounded-xl transition shadow-lg flex items-center justify-center gap-2 uppercase tracking-wider text-sm">
                  ➕ Aportar / Retirar
                </button>
              ) : (
                <div className="bg-emerald-50 text-emerald-700 font-bold p-3.5 rounded-xl text-center border border-emerald-200 uppercase tracking-widest text-sm">🎉 Conquistada!</div>
              )}
            </div>
          )
        })
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans sm:pb-0 overflow-x-hidden">
      <div className="max-w-md mx-auto bg-slate-50 min-h-screen relative shadow-2xl">
        <div className="p-5 sm:p-6">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'comportamento' && renderComportamento()}
          {activeTab === 'orcamento' && renderOrcamento()}
          {activeTab === 'dividas' && renderDividas()}
          {activeTab === 'metas' && renderMetas()}
        </div>

        <button onClick={() => setShowAddModal(true)} className="fixed md:absolute bottom-24 right-6 bg-[#800020] text-yellow-500 w-14 h-14 flex items-center justify-center rounded-full shadow-[0_8px_30px_rgba(128,0,32,0.4)] hover:scale-105 transition-transform z-40 focus:outline-none text-2xl font-black">
          +
        </button>

        {showAporteModal && metaSelecionada && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black text-[#0f172a] leading-tight">Mover Capital:<br/> <span className="text-yellow-600">{metaSelecionada.sonho}</span></h2>
                <button onClick={() => setShowAporteModal(false)} className="bg-slate-100 p-2 rounded-full text-slate-600 hover:bg-slate-200 transition-colors">❌</button>
              </div>
              <form onSubmit={handleAportarMeta}>
                <label className="text-[10px] font-black text-slate-400 mb-2 block uppercase tracking-widest text-center">Para estornar/retirar, coloque o sinal de menos (ex: -50)</label>
                <input required type="number" step="0.01" autoFocus placeholder="0.00" value={valorAporte} onChange={e => setValorAporte(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-5 text-2xl font-black text-[#0f172a] focus:outline-none focus:ring-4 focus:ring-yellow-500/30 text-center mb-6" />
                <button type="submit" className="w-full bg-yellow-500 hover:bg-yellow-600 text-[#0f172a] font-black py-4 rounded-xl shadow-lg uppercase tracking-wider transition-colors">Confirmar Operação</button>
              </form>
            </div>
          </div>
        )}

        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center mb-6 sticky top-0 bg-white z-10 pt-2 pb-2">
                <h2 className="text-2xl font-black text-[#0f172a] tracking-tight">Novo Registro</h2>
                <button onClick={() => setShowAddModal(false)} className="bg-slate-100 p-2.5 rounded-full text-slate-600 hover:bg-rose-100 hover:text-rose-600 transition">❌</button>
              </div>
              <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8">
                <button type="button" onClick={() => setFormType('transacao')} className={`flex-1 py-2.5 px-1 text-xs font-bold uppercase tracking-wider rounded-xl transition ${formType === 'transacao' ? 'bg-white shadow-sm text-[#0f172a]' : 'text-slate-400'}`}>Diário</button>
                <button type="button" onClick={() => setFormType('divida')} className={`flex-1 py-2.5 px-1 text-xs font-bold uppercase tracking-wider rounded-xl transition ${formType === 'divida' ? 'bg-white shadow-sm text-[#800020]' : 'text-slate-400'}`}>Empréstimos</button>
                <button type="button" onClick={() => setFormType('meta')} className={`flex-1 py-2.5 px-1 text-xs font-bold uppercase tracking-wider rounded-xl transition ${formType === 'meta' ? 'bg-white shadow-sm text-yellow-600' : 'text-slate-400'}`}>Meta</button>
              </div>
              <form onSubmit={handleSaveData} className="space-y-5 pb-4">
                {formType === 'transacao' && (
                  <>
                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <button type="button" onClick={() => setNovaTrans({...novaTrans, tipo: 'gasto'})} className={`py-3.5 rounded-xl text-sm font-black uppercase tracking-wider border-2 ${novaTrans.tipo === 'gasto' ? 'bg-rose-50 border-rose-500 text-rose-700' : 'bg-transparent border-slate-200 text-slate-400'}`}>Saída</button>
                      <button type="button" onClick={() => setNovaTrans({...novaTrans, tipo: 'receita'})} className={`py-3.5 rounded-xl text-sm font-black uppercase tracking-wider border-2 ${novaTrans.tipo === 'receita' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-transparent border-slate-200 text-slate-400'}`}>Entrada</button>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Descrição</label>
                      <input required type="text" placeholder="Ex: Pix, Lanche..." value={novaTrans.desc} onChange={e => setNovaTrans({...novaTrans, desc: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#0f172a] font-bold text-slate-800" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Valor (R$)</label>
                        <input required type="number" step="0.01" placeholder="0.00" value={novaTrans.valor} onChange={e => setNovaTrans({...novaTrans, valor: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-base focus:outline-none focus:ring-2 focus:ring-[#0f172a] font-black text-[#0f172a]" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Data</label>
                        <input required type="date" value={novaTrans.dataTrans} onChange={e => setNovaTrans({...novaTrans, dataTrans: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f172a] font-bold text-slate-600" />
                      </div>
                    </div>
                    {novaTrans.tipo === 'gasto' && (
                      <div className="bg-slate-100 p-5 rounded-2xl border border-slate-200 space-y-4">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 mb-1.5 block uppercase tracking-widest">Categoria da despesa</label>
                          <select value={novaTrans.categoria} onChange={e => setNovaTrans({...novaTrans, categoria: e.target.value})} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f172a] font-bold text-slate-700">
                            {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-500 mb-1.5 block uppercase tracking-widest">Emoção da compra</label>
                          <select value={novaTrans.emo} onChange={e => setNovaTrans({...novaTrans, emo: e.target.value})} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f172a] font-bold text-slate-700">
                            {EMOCOES.map(e => <option key={e} value={e}>{e}</option>)}
                          </select>
                        </div>
                        <label className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 cursor-pointer">
                          <input type="checkbox" checked={novaTrans.impulso} onChange={e => setNovaTrans({...novaTrans, impulso: e.target.checked})} className="w-5 h-5 accent-[#800020]" />
                          <span className="text-sm text-slate-800 font-bold">Compra por impulso?</span>
                        </label>
                      </div>
                    )}
                  </>
                )}
                {formType === 'divida' && (
                  <>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Credor</label>
                      <input required type="text" placeholder="Ex: Itaú..." value={novaDivida.credor} onChange={e => setNovaDivida({...novaDivida, credor: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#800020] font-bold text-slate-800" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Saldo Devedor (R$)</label>
                      <input required type="number" step="0.01" placeholder="5000.00" value={novaDivida.valorTotal} onChange={e => setNovaDivida({...novaDivida, valorTotal: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#800020] font-black text-[#0f172a]" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Juros (%)</label>
                        <input required type="number" step="0.01" placeholder="12.5" value={novaDivida.juros} onChange={e => setNovaDivida({...novaDivida, juros: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#800020] font-bold" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Parcela (R$)</label>
                        <input required type="number" step="0.01" placeholder="350.00" value={novaDivida.parcela} onChange={e => setNovaDivida({...novaDivida, parcela: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#800020] font-bold" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Nº Parcelas</label>
                        <input required type="number" placeholder="24" value={novaDivida.numParcelas} onChange={e => setNovaDivida({...novaDivida, numParcelas: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#800020] font-bold" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Vencimento</label>
                        <input required type="number" min="1" max="31" placeholder="15" value={novaDivida.diaVencimento} onChange={e => setNovaDivida({...novaDivida, diaVencimento: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#800020] font-bold" />
                      </div>
                    </div>
                  </>
                )}
                {formType === 'meta' && (
                  <>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Alvo / Sonho</label>
                      <input required type="text" placeholder="Ex: Reserva..." value={novaMeta.sonho} onChange={e => setNovaMeta({...novaMeta, sonho: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-base focus:outline-none focus:ring-2 focus:ring-yellow-500 font-bold text-slate-800" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Alvo (R$)</label>
                        <input required type="number" step="0.01" placeholder="15000.00" value={novaMeta.valorAlvo} onChange={e => setNovaMeta({...novaMeta, valorAlvo: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 focus:outline-none focus:ring-2 focus:ring-yellow-500 font-black text-[#0f172a]" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Data Limite</label>
                        <input required type="date" value={novaMeta.dataAlvo} onChange={e => setNovaMeta({...novaMeta, dataAlvo: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 focus:outline-none focus:ring-2 focus:ring-yellow-500 font-bold" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 mb-1.5 block uppercase tracking-widest">Atual (R$)</label>
                      <input type="number" step="0.01" placeholder="0.00" value={novaMeta.valorAtual} onChange={e => setNovaMeta({...novaMeta, valorAtual: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 focus:outline-none focus:ring-2 focus:ring-yellow-500 font-bold text-[#0f172a]" />
                    </div>
                  </>
                )}
                <button type="submit" className={`w-full font-black py-4 rounded-xl mt-8 transition shadow-[0_8px_20px_rgba(0,0,0,0.15)] uppercase tracking-widest ${formType === 'transacao' ? 'bg-[#0f172a] hover:bg-slate-800 text-yellow-500' : formType === 'divida' ? 'bg-[#800020] hover:bg-rose-900 text-white' : 'bg-yellow-500 hover:bg-yellow-600 text-[#0f172a]'}`}>
                  Lançar no Sistema
                </button>
              </form>
            </div>
          </div>
        )}

        <div className="fixed md:absolute bottom-0 w-full max-w-md bg-white border-t border-slate-100 flex justify-between px-2 sm:px-4 py-4 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.06)] z-30">
          <button type="button" onClick={() => setActiveTab('dashboard')} className={`flex flex-col items-center gap-1.5 min-w-[50px] transition-colors ${activeTab === 'dashboard' ? 'text-[#0f172a]' : 'text-slate-300'}`}><span className="text-xl">🏠</span><span className="text-[10px] font-black uppercase tracking-widest">Início</span></button>
          <button type="button" onClick={() => setActiveTab('comportamento')} className={`flex flex-col items-center gap-1.5 min-w-[50px] transition-colors ${activeTab === 'comportamento' ? 'text-[#800020]' : 'text-slate-300'}`}><span className="text-xl">🧠</span><span className="text-[10px] font-black uppercase tracking-widest">Mente</span></button>
          <button type="button" onClick={() => setActiveTab('orcamento')} className={`flex flex-col items-center gap-1.5 min-w-[50px] transition-colors ${activeTab === 'orcamento' ? 'text-emerald-600' : 'text-slate-300'}`}><span className="text-xl">📊</span><span className="text-[10px] font-black uppercase tracking-widest">Orçamento</span></button>
          <button type="button" onClick={() => setActiveTab('dividas')} className={`flex flex-col items-center gap-1.5 min-w-[50px] transition-colors ${activeTab === 'dividas' ? 'text-rose-700' : 'text-slate-300'}`}><span className="text-xl">💳</span><span className="text-[10px] font-black uppercase tracking-widest">Dívidas</span></button>
          <button type="button" onClick={() => setActiveTab('metas')} className={`flex flex-col items-center gap-1.5 min-w-[50px] transition-colors ${activeTab === 'metas' ? 'text-yellow-600' : 'text-slate-300'}`}><span className="text-xl">🎯</span><span className="text-[10px] font-black uppercase tracking-widest">Metas</span></button>
        </div>
      </div>
    </div>
  );
}