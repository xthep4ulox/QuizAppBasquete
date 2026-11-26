import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------------------------------------------------------------
// DADOS: 10 perguntas (correta = índice da alternativa certa)
// ---------------------------------------------------------------
const PERGUNTAS = [
  {
    pergunta: 'Qual desses times possume mais títulos?',
    opcoes: ['Boston Celtics', 'Golden State Warrios', 'Chicago bulls', 'Lakers'],
    correta: 0,
    tema: { fundo: '#3b2512', cartao: '#5c3a1c', destaque: '#f59e0b', emoji: '👥' },
  },
  {
    pergunta: 'Quantos pontos vale um lance livre?',
    opcoes: ['1 ponto', '2 pontos', '3 pontos', '4 pontos'],
    correta: 0,
    tema: { fundo: '#042f2e', cartao: '#115e59', destaque: '#2dd4bf', emoji: '🎯' },
  },
  {
    pergunta: 'Quantos pontos vale uma cesta feita pisando na linha de três pontos?',
    opcoes: ['1 ponto', '2 pontos', '3 pontos', '4 pontos'],
    correta: 1,
    tema: { fundo: '#2e1065', cartao: '#4c1d95', destaque: '#a78bfa', emoji: '3️⃣' },
  },
  {
    pergunta: 'Como se chama o ato de quicar a bola no chão para se movimentar?',
    opcoes: ['Passe', 'Drible', 'Arremesso', 'Rebote'],
    correta: 1,
    tema: { fundo: '#431407', cartao: '#7c2d12', destaque: '#fb923c', emoji: '⛹️' },
  },
  {
    pergunta: 'Como se chama a jogada em que o jogador pula e coloca a bola na cesta por cima do aro?',
    opcoes: ['Enterrada', 'Bandeja', 'Finta', 'Passe'],
    correta: 0,
    tema: { fundo: '#500724', cartao: '#831843', destaque: '#f472b6', emoji: '🔥' },
  },
  {
    pergunta: 'Qual lenda do Chicago Bulls usava a camisa número 23?',
    opcoes: ['Kobe Bryant', 'Michael Jordan', "Shaquille O'Neal", 'Magic Johnson'],
    correta: 1,
    tema: { fundo: '#0a0a0a', cartao: '#262626', destaque: '#ef4444', emoji: '🐂' },
  },
  {
    pergunta: 'Qual é o nome da principal liga profissional de basquete dos Estados Unidos?',
    opcoes: ['NFL', 'MLB', 'NBA', 'NHL'],
    correta: 2,
    tema: { fundo: '#172554', cartao: '#1e3a8a', destaque: '#60a5fa', emoji: '🏟️' },
  },
  {
    pergunta: 'Qual craque brasileiro ficou conhecido como "Mão Santa"?',
    opcoes: ['Leandrinho', 'Oscar Schmidt', 'Nenê', 'Marcelinho Huertas'],
    correta: 1,
    tema: { fundo: '#052e16', cartao: '#14532d', destaque: '#facc15', emoji: '🇧🇷' },
  },
  {
    pergunta: 'Em quantos períodos (quartos) é dividido um jogo de basquete?',
    opcoes: ['2', '3', '4', '5'],
    correta: 2,
    tema: { fundo: '#1e293b', cartao: '#334155', destaque: '#38bdf8', emoji: '⏱️' },
  },
  {
    pergunta: 'Como se chama o ato de pegar a bola que sobra depois de um arremesso errado?',
    opcoes: ['Rebote', 'Toco', 'Assistência', 'Drible'],
    correta: 0,
    tema: { fundo: '#1e1b4b', cartao: '#312e81', destaque: '#818cf8', emoji: '🙌' },
  },
];

const TEMPO_POR_PERGUNTA = 15; // segundos
const LETRAS = ['A', 'B', 'C', 'D'];
const CHAVE_RANKING = '@quiz_basquete_ranking';

// ---------------------------------------------------------------
// FUNÇÕES AUXILIARES
// ---------------------------------------------------------------

// Embaralha a ordem das perguntas a cada partida
function embaralhar(lista) {
  return [...lista].sort(() => Math.random() - 0.5);
}

// Lê o ranking salvo no aparelho (AsyncStorage)
async function carregarRanking() {
  try {
    const json = await AsyncStorage.getItem(CHAVE_RANKING);
    return json ? JSON.parse(json) : [];
  } catch (e) {
    return [];
  }
}

// Mais acertos primeiro. Em caso de empate, quem terminou antes fica na frente.
function ordenar(lista) {
  return [...lista].sort((a, b) => b.pontos - a.pontos || a.id - b.id);
}

// Linha reutilizada no ranking e no card "ao seu redor"
function LinhaRanking({ posicao, item, destaque }) {
  const medalha =
    posicao === 1 ? '🥇' : posicao === 2 ? '🥈' : posicao === 3 ? '🥉' : `${posicao}º`;

  return (
    <View style={[styles.linha, destaque && styles.linhaDestaque]}>
      <Text style={styles.linhaPos}>{medalha}</Text>
      <Text
        style={[styles.linhaNome, destaque && styles.linhaNomeDestaque]}
        numberOfLines={1}
      >
        {item.nome}
        {destaque ? ' (você)' : ''}
      </Text>
      <Text style={styles.linhaPontos}>
        {item.pontos}/{item.total}
      </Text>
    </View>
  );
}

export default function App() {
  const [tela, setTela] = useState('inicio'); // 'inicio' | 'quiz' | 'resultado' | 'ranking'
  const [nome, setNome] = useState('');
  const [perguntas, setPerguntas] = useState(PERGUNTAS);
  const [indice, setIndice] = useState(0);
  const [marcada, setMarcada] = useState(null); // alternativa marcada, ainda não enviada
  const [selecionada, setSelecionada] = useState(null); // resposta enviada (-1 = tempo esgotado)
  const [pontos, setPontos] = useState(0);
  const [respostas, setRespostas] = useState([]);
  const [tempo, setTempo] = useState(TEMPO_POR_PERGUNTA);

  const [ranking, setRanking] = useState([]);
  const [meuId, setMeuId] = useState(null); // id do participante atual no ranking
  const [origemRanking, setOrigemRanking] = useState('inicio');

  const atual = perguntas[indice];
  const tema = atual.tema; // cores da pergunta atual

  // ----- Cronômetro -----
  useEffect(() => {
    if (tela !== 'quiz' || selecionada !== null) return;

    if (tempo === 0) {
      // Acabou o tempo: envia o que estiver marcado (ou conta como sem resposta)
      responder(marcada !== null ? marcada : -1);
      return;
    }

    const id = setTimeout(() => setTempo((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [tela, selecionada, tempo]);

  // ----- Funções do jogo -----
  function iniciar() {
    if (nome.trim() === '') return;
    setPerguntas(embaralhar(PERGUNTAS));
    setIndice(0);
    setPontos(0);
    setRespostas([]);
    setMarcada(null);
    setSelecionada(null);
    setTempo(TEMPO_POR_PERGUNTA);
    setMeuId(null);
    setTela('quiz');
  }

  function responder(opcao) {
    if (selecionada !== null) return; // evita enviar duas vezes

    if (opcao === atual.correta) setPontos((p) => p + 1);

    setRespostas((r) => [
      ...r,
      {
        pergunta: atual.pergunta,
        escolhida: opcao === -1 ? 'Sem resposta' : atual.opcoes[opcao],
        correta: atual.opcoes[atual.correta],
        acertou: opcao === atual.correta,
      },
    ]);
    setSelecionada(opcao);
  }

  function proxima() {
    if (indice + 1 === perguntas.length) {
      finalizar();
    } else {
      setIndice(indice + 1);
      setMarcada(null);
      setSelecionada(null);
      setTempo(TEMPO_POR_PERGUNTA);
    }
  }

  // Salva o participante no ranking e vai para a tela de resultado
  async function finalizar() {
    const novo = {
      id: Date.now(),
      nome: nome.trim(),
      pontos,
      total: perguntas.length,
    };

    const lista = ordenar([...(await carregarRanking()), novo]);

    try {
      await AsyncStorage.setItem(CHAVE_RANKING, JSON.stringify(lista));
    } catch (e) {
      // se falhar ao salvar, o ranking dessa sessão ainda funciona
    }

    setRanking(lista);
    setMeuId(novo.id);
    setTela('resultado');
  }

  async function abrirRanking(origem) {
    setRanking(await carregarRanking());
    setOrigemRanking(origem);
    setTela('ranking');
  }

  function limparRanking() {
    Alert.alert('Limpar ranking', 'Isso apaga todos os participantes. Continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await AsyncStorage.removeItem(CHAVE_RANKING);
          } catch (e) {}
          setRanking([]);
          setMeuId(null);
          setOrigemRanking('inicio');
        },
      },
    ]);
  }

  function proximoParticipante() {
    setNome('');
    setTela('inicio');
  }

  function mensagemFinal() {
    const pct = (pontos / perguntas.length) * 100;
    if (pct === 100) return 'Perfeito! Você é um craque do basquete! 🏆';
    if (pct >= 70) return 'Muito bem! Ótimo resultado! 👏';
    if (pct >= 50) return 'Bom, mas dá para melhorar! 🙂';
    return 'Vá treinar mais e tente de novo! 🏀';
  }

  // Estilo de cada alternativa (usa as cores do tema da pergunta)
  function estiloOpcao(i) {
    const base = [styles.opcao, { backgroundColor: tema.cartao }];

    if (selecionada === null) {
      if (marcada === null) return base;
      if (i === marcada)
        return [...base, { backgroundColor: tema.destaque + '55', borderColor: tema.destaque }];
      return [...base, styles.opcaoMenosDestaque];
    }
    if (i === atual.correta) return [...base, styles.opcaoCerta];
    if (i === selecionada) return [...base, styles.opcaoErrada];
    return [...base, styles.opcaoDesativada];
  }

  // ---------------------------------------------------------------
  // TELA 1: INÍCIO (pede o nome)
  // ---------------------------------------------------------------
  if (tela === 'inicio') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <KeyboardAvoidingView
          style={styles.centro}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Text style={styles.emoji}>🏀</Text>
          <Text style={styles.titulo}>Quiz de Basquete</Text>
          <Text style={styles.subtitulo}>
            {PERGUNTAS.length} perguntas • {TEMPO_POR_PERGUNTA}s por pergunta
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Digite seu nome"
            placeholderTextColor="#818cf8"
            value={nome}
            onChangeText={setNome}
            maxLength={20}
            returnKeyType="done"
            onSubmitEditing={iniciar}
          />

          <TouchableOpacity
            style={[styles.botao, nome.trim() === '' && styles.botaoDesativado]}
            onPress={iniciar}
            disabled={nome.trim() === ''}
          >
            <Text style={styles.botaoTexto}>Começar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoSecundario}
            onPress={() => abrirRanking('inicio')}
          >
            <Text style={styles.botaoSecundarioTexto}>🏆 Ver ranking</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------------
  // TELA 4: RANKING COMPLETO
  // ---------------------------------------------------------------
  if (tela === 'ranking') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={styles.resultadoScroll}>
          <Text style={styles.titulo}>🏆 Ranking</Text>
          <Text style={styles.subtitulo}>
            {ranking.length} {ranking.length === 1 ? 'participação' : 'participações'}
          </Text>

          {ranking.length === 0 && (
            <Text style={styles.mensagem}>Nenhum participante ainda.</Text>
          )}

          {ranking.map((item, i) => (
            <LinhaRanking
              key={item.id}
              posicao={i + 1}
              item={item}
              destaque={item.id === meuId}
            />
          ))}

          <TouchableOpacity
            style={styles.botao}
            onPress={() => setTela(origemRanking)}
          >
            <Text style={styles.botaoTexto}>Voltar</Text>
          </TouchableOpacity>

          {ranking.length > 0 && (
            <TouchableOpacity style={styles.botaoSecundario} onPress={limparRanking}>
              <Text style={styles.botaoPerigoTexto}>Limpar ranking</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------------
  // TELA 3: RESULTADO + POSIÇÃO NO RANKING
  // ---------------------------------------------------------------
  if (tela === 'resultado') {
    const pos = ranking.findIndex((r) => r.id === meuId);
    const acima = pos > 0 ? ranking[pos - 1] : null;
    const abaixo = pos < ranking.length - 1 ? ranking[pos + 1] : null;
    const eu = ranking[pos];

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={styles.resultadoScroll}>
          <Text style={styles.subtitulo}>{nome.trim()}, você fez</Text>
          <Text style={styles.placar}>
            {pontos}/{perguntas.length}
          </Text>
          <Text style={styles.mensagem}>{mensagemFinal()}</Text>

          {/* Posição em destaque */}
          <View style={styles.posicaoBox}>
            <Text style={styles.posicaoLabel}>Sua posição no ranking</Text>
            <Text style={styles.posicaoNumero}>{pos + 1}º lugar</Text>
            <Text style={styles.posicaoDe}>de {ranking.length} participações</Text>
          </View>

          {/* Quem está acima e abaixo */}
          <View style={styles.vizinhos}>
            {acima ? (
              <LinhaRanking posicao={pos} item={acima} />
            ) : (
              <Text style={styles.vizinhoAviso}>👑 Você é TOP ONE FROM BRAZIL BABY!</Text>
            )}

            <LinhaRanking posicao={pos + 1} item={eu} destaque />

            {abaixo ? (
              <LinhaRanking posicao={pos + 2} item={abaixo} />
            ) : (
              <Text style={styles.vizinhoAviso}>Ninguém abaixo de você ainda.</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.botao}
            onPress={() => abrirRanking('resultado')}
          >
            <Text style={styles.botaoTexto}>Ver ranking completo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoSecundario} onPress={proximoParticipante}>
            <Text style={styles.botaoSecundarioTexto}>Próximo participante</Text>
          </TouchableOpacity>

          <Text style={styles.revisaoTitulo}>Revisão das respostas</Text>
          {respostas.map((r, i) => (
            <View
              key={i}
              style={[
                styles.revisaoItem,
                r.acertou ? styles.bordaCerta : styles.bordaErrada,
              ]}
            >
              <Text style={styles.revisaoPergunta}>
                {i + 1}. {r.pergunta}
              </Text>
              <Text style={styles.revisaoTexto}>
                Sua resposta: {r.escolhida} {r.acertou ? '✅' : '❌'}
              </Text>
              {!r.acertou && (
                <Text style={styles.revisaoTexto}>Resposta correta: {r.correta}</Text>
              )}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------------
  // TELA 2: QUIZ
  // ---------------------------------------------------------------
  const progresso = ((indice + (selecionada !== null ? 1 : 0)) / perguntas.length) * 100;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: tema.fundo }]}>
      <StatusBar barStyle="light-content" />

      {/* Cabeçalho */}
      <View style={styles.cabecalho}>
        <Text style={[styles.cabecalhoTexto, { color: tema.destaque }]}>
          {nome.trim()} • {indice + 1}/{perguntas.length}
        </Text>
        <Text
          style={[
            styles.cabecalhoTexto,
            { color: tema.destaque },
            tempo <= 5 && styles.tempoCritico,
          ]}
        >
          ⏱ {tempo}s
        </Text>
      </View>

      {/* Barra de progresso */}
      <View style={[styles.barraFundo, { backgroundColor: tema.cartao }]}>
        <View
          style={[
            styles.barraPreenchida,
            { width: `${progresso}%`, backgroundColor: tema.destaque },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.quizScroll}>
        <Text style={styles.temaEmoji}>{tema.emoji}</Text>
        <Text style={styles.pergunta}>{atual.pergunta}</Text>

        {atual.opcoes.map((texto, i) => (
          <TouchableOpacity
            key={i}
            style={estiloOpcao(i)}
            onPress={() => setMarcada(i)} // marcar / trocar a escolha
            disabled={selecionada !== null}
          >
            <Text style={[styles.letra, { color: tema.destaque }]}>{LETRAS[i]}</Text>
            <Text style={styles.opcaoTexto}>{texto}</Text>
          </TouchableOpacity>
        ))}

        {/* Antes de enviar: botão de confirmar */}
        {selecionada === null && (
          <TouchableOpacity
            style={[
              styles.botao,
              { backgroundColor: tema.destaque },
              marcada === null && styles.botaoDesativado,
            ]}
            onPress={() => responder(marcada)}
            disabled={marcada === null}
          >
            <Text style={[styles.botaoTexto, { color: tema.fundo }]}>Confirmar resposta</Text>
          </TouchableOpacity>
        )}

        {/* Depois de enviar: feedback e botão de próxima */}
        {selecionada !== null && (
          <View style={styles.feedbackBox}>
            <Text style={styles.feedback}>
              {selecionada === -1
                ? '⏰ Tempo esgotado!'
                : selecionada === atual.correta
                ? '✅ Resposta correta!'
                : '❌ Resposta errada!'}
            </Text>
            <TouchableOpacity
              style={[styles.botao, { backgroundColor: tema.destaque }]}
              onPress={proxima}
            >
              <Text style={[styles.botaoTexto, { color: tema.fundo }]}>
                {indice + 1 === perguntas.length ? 'Ver resultado' : 'Próxima'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Text style={[styles.pontosRodape, { color: tema.destaque }]}>Acertos: {pontos}</Text>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------
// ESTILOS
// ---------------------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1e1b4b' },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emoji: { fontSize: 64, marginBottom: 12 },
  titulo: { fontSize: 26, fontWeight: 'bold', color: '#fff', textAlign: 'center' },
  subtitulo: { fontSize: 16, color: '#c7d2fe', marginTop: 8, marginBottom: 24, textAlign: 'center' },

  input: {
    alignSelf: 'stretch',
    backgroundColor: '#312e81',
    color: '#fff',
    fontSize: 18,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4f46e5',
    textAlign: 'center',
  },

  botao: {
    backgroundColor: '#6366f1',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  botaoDesativado: { opacity: 0.4 },
  botaoTexto: { color: '#fff', fontSize: 18, fontWeight: '600' },
  botaoSecundario: { paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  botaoSecundarioTexto: { color: '#c7d2fe', fontSize: 16 },
  botaoPerigoTexto: { color: '#f87171', fontSize: 15 },

  // Quiz
  cabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  cabecalhoTexto: { color: '#c7d2fe', fontSize: 16, fontWeight: '600' },
  tempoCritico: { color: '#f87171' },
  barraFundo: {
    height: 8,
    backgroundColor: '#312e81',
    borderRadius: 4,
    marginHorizontal: 20,
    marginTop: 12,
    overflow: 'hidden',
  },
  barraPreenchida: { height: '100%', backgroundColor: '#818cf8' },
  quizScroll: { padding: 20 },
  temaEmoji: { fontSize: 40, marginBottom: 8 },
  pergunta: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 24 },

  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#312e81',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  opcaoMarcada: { backgroundColor: '#4f46e5', borderColor: '#a5b4fc' },
  opcaoMenosDestaque: { opacity: 0.55 },
  opcaoCerta: { backgroundColor: '#15803d', borderColor: '#bbf7d0' },
  opcaoErrada: { backgroundColor: '#b91c1c', borderColor: '#fecaca' },
  opcaoDesativada: { opacity: 0.5 },
  letra: {
    color: '#a5b4fc',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 14,
    width: 20,
  },
  opcaoTexto: { color: '#fff', fontSize: 17, flex: 1 },

  feedbackBox: { alignItems: 'center', marginTop: 8 },
  feedback: { color: '#fff', fontSize: 18, fontWeight: '600' },
  pontosRodape: { textAlign: 'center', color: '#a5b4fc', paddingBottom: 12 },

  // Resultado e ranking
  resultadoScroll: { padding: 20, alignItems: 'center' },
  placar: { fontSize: 56, fontWeight: 'bold', color: '#818cf8' },
  mensagem: { fontSize: 18, color: '#fff', textAlign: 'center', marginBottom: 20 },

  posicaoBox: {
    alignSelf: 'stretch',
    backgroundColor: '#4f46e5',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#a5b4fc',
  },
  posicaoLabel: { color: '#e0e7ff', fontSize: 14 },
  posicaoNumero: { color: '#fff', fontSize: 40, fontWeight: 'bold', marginVertical: 4 },
  posicaoDe: { color: '#e0e7ff', fontSize: 14 },

  vizinhos: { alignSelf: 'stretch' },
  vizinhoAviso: {
    color: '#c7d2fe',
    textAlign: 'center',
    paddingVertical: 10,
    fontSize: 15,
  },

  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: '#312e81',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  linhaDestaque: { backgroundColor: '#4f46e5', borderColor: '#fbbf24' },
  linhaPos: { color: '#fff', fontSize: 18, fontWeight: 'bold', width: 48 },
  linhaNome: { color: '#e0e7ff', fontSize: 17, flex: 1 },
  linhaNomeDestaque: { color: '#fff', fontWeight: 'bold' },
  linhaPontos: { color: '#fff', fontSize: 17, fontWeight: '600' },

  revisaoTitulo: {
    alignSelf: 'flex-start',
    color: '#c7d2fe',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 24,
    marginBottom: 12,
  },
  revisaoItem: {
    alignSelf: 'stretch',
    backgroundColor: '#312e81',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 5,
  },
  bordaCerta: { borderLeftColor: '#4ade80' },
  bordaErrada: { borderLeftColor: '#f87171' },
  revisaoPergunta: { color: '#fff', fontWeight: '600', marginBottom: 4 },
  revisaoTexto: { color: '#c7d2fe', fontSize: 14 },
});