import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { Skeleton } from '../components/ui/skeleton';
import {
  MessageCircle,
  Send,
  Sparkles,
  User,
  BookOpen,
  Loader2
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const suggestedQuestions = [
  "¿Qué dice la Biblia sobre el perdón?",
  "¿Cuál es el significado de Juan 3:16?",
  "¿Cómo puedo fortalecer mi fe?",
  "¿Qué enseña la Biblia sobre la oración?",
  "¿Por qué Dios permite el sufrimiento?",
  "¿Qué es la gracia según la Biblia?",
];

export const BibleQA = () => {
  const { user, login } = useAuth();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) {
        setHistoryLoading(false);
        return;
      }
      try {
        const response = await axios.get(`${API_URL}/api/bible-qa/history`, {
          withCredentials: true
        });
        const history = response.data.map(qa => ([
          { role: 'user', content: qa.question },
          { role: 'assistant', content: qa.answer }
        ])).flat();
        setMessages(history);
      } catch (error) {
        console.error('Error fetching history:', error);
      } finally {
        setHistoryLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    const userMessage = { role: 'user', content: question };
    setMessages(prev => [...prev, userMessage]);
    setQuestion('');
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/bible-qa`,
        { question: question },
        { withCredentials: true }
      );
      
      const assistantMessage = { role: 'assistant', content: response.data.answer };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error asking question:', error);
      const errorMessage = { 
        role: 'assistant', 
        content: 'Lo siento, hubo un error al procesar tu pregunta. Por favor, intenta de nuevo.' 
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestedQuestion = (q) => {
    setQuestion(q);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8" data-testid="bible-qa-page">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Preguntas Bíblicas
          </h1>
          <p className="text-slate-600 max-w-xl mx-auto">
            Nuestro asistente con inteligencia artificial te ayudará a encontrar 
            respuestas fundamentadas en las Escrituras.
          </p>
        </div>

        {/* Chat Container */}
        <Card className="border-0 shadow-xl overflow-hidden" data-testid="chat-container">
          {/* Messages Area */}
          <ScrollArea className="h-[400px] sm:h-[500px]">
            <CardContent className="p-4 sm:p-6">
              {historyLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                      <Skeleton className={`h-16 ${i % 2 === 0 ? 'w-2/3' : 'w-3/4'} rounded-2xl`} />
                    </div>
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-blue-200 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-700 mb-2">
                    ¡Haz tu primera pregunta!
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Pregunta sobre teología, vida cristiana, o cualquier duda bíblica.
                  </p>
                  
                  {/* Suggested Questions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg mx-auto">
                    {suggestedQuestions.map((q, i) => (
                      <Button
                        key={i}
                        variant="outline"
                        size="sm"
                        onClick={() => handleSuggestedQuestion(q)}
                        className="text-left justify-start h-auto py-2 px-3 text-xs"
                        data-testid={`suggested-question-${i}`}
                      >
                        {q}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      data-testid={`message-${index}`}
                    >
                      <div className={`flex items-start gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          msg.role === 'user' 
                            ? 'bg-blue-600' 
                            : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                        }`}>
                          {msg.role === 'user' 
                            ? <User className="w-4 h-4 text-white" />
                            : <Sparkles className="w-4 h-4 text-white" />
                          }
                        </div>
                        <div className={`px-4 py-3 ${
                          msg.role === 'user'
                            ? 'chat-bubble-user'
                            : 'chat-bubble-ai'
                        }`}>
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {loading && (
                    <div className="flex justify-start" data-testid="loading-message">
                      <div className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                          <Sparkles className="w-4 h-4 text-white" />
                        </div>
                        <div className="chat-bubble-ai px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="text-sm text-slate-500">Pensando...</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </CardContent>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t border-slate-200 bg-white p-4">
            <form onSubmit={handleSubmit} className="flex items-center gap-3">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Escribe tu pregunta bíblica..."
                className="flex-1"
                disabled={loading}
                data-testid="question-input"
              />
              <Button 
                type="submit" 
                disabled={!question.trim() || loading}
                className="btn-primary"
                data-testid="send-btn"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
            <p className="text-xs text-slate-400 mt-2 text-center">
              Las respuestas son generadas por IA y deben ser verificadas con las Escrituras.
            </p>
          </div>
        </Card>

        {/* Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
          <Card className="bg-white/70 border-0">
            <CardContent className="p-4 text-center">
              <BookOpen className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <h4 className="font-semibold text-slate-900 text-sm">Basado en la Biblia</h4>
              <p className="text-xs text-slate-500 mt-1">Respuestas fundamentadas en las Escrituras</p>
            </CardContent>
          </Card>
          <Card className="bg-white/70 border-0">
            <CardContent className="p-4 text-center">
              <MessageCircle className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <h4 className="font-semibold text-slate-900 text-sm">Conversacional</h4>
              <p className="text-xs text-slate-500 mt-1">Pregunta de forma natural</p>
            </CardContent>
          </Card>
          <Card className="bg-white/70 border-0">
            <CardContent className="p-4 text-center">
              <Sparkles className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <h4 className="font-semibold text-slate-900 text-sm">IA Avanzada</h4>
              <p className="text-xs text-slate-500 mt-1">Powered by GPT-5.2</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
