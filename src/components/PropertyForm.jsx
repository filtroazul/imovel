import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';

// Componente de Formulário de Cadastro de Imóvel
export default function PropertyForm() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [address, setAddress] = useState('');
  const [tags, setTags] = useState('');
  const [contact, setContact] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Simulação de usuário logado. Em um app real, você obterá isso do contexto de autenticação.
  // O código de exemplo usa `user`, então vamos simular um objeto user.
  // **ATENÇÃO**: Em produção, substitua esta simulação pela lógica de autenticação real.
  const user = { id: 'a-simulated-user-uuid-12345' }; 

  const handleFileChange = (e) => {
    // Validações recomendadas (Tipos, Tamanho, Limite)
    const selectedFiles = Array.from(e.target.files);
    const validFiles = selectedFiles.filter(file => {
      const allowedTypes = ['image/png', 'image/jpeg', 'video/mp4', 'video/webm'];
      const maxSizeMB = 50; // 50 MB
      const isValidType = allowedTypes.includes(file.type);
      const isValidSize = file.size <= maxSizeMB * 1024 * 1024;

      if (!isValidType) {
        setMessage(`Arquivo ${file.name} tem tipo inválido (${file.type}).`);
      }
      if (!isValidSize) {
        setMessage(`Arquivo ${file.name} excede o tamanho máximo de ${maxSizeMB}MB.`);
      }
      return isValidType && isValidSize;
    });

    // Limite de 10 imagens + 1 vídeo (simplificado para 11 arquivos no total por enquanto)
    if (files.length + validFiles.length > 11) {
        setMessage('Limite de 11 arquivos (10 imagens + 1 vídeo) excedido.');
        setFiles(files); // Mantém os arquivos antigos
    } else {
        setFiles([...files, ...validFiles]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (!user) {
      setMessage("Erro: Usuário não logado. Por favor, faça login antes de enviar.");
      setLoading(false);
      return;
    }

    if (files.length === 0) {
        setMessage("Por favor, selecione pelo menos uma mídia para upload.");
        setLoading(false);
        return;
    }

    const uploadedUrls = [];

    // 1. Upload das mídias para o Storage do Supabase
    for (const file of files) {
      const fileName = `${user.id}/${Date.now()}_${file.name}`;

      const { data, error } = await supabase
        .storage
        .from("imoveis") // O bucket deve ser criado no Supabase
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false
        });

      if (error) {
        console.error("Erro no upload:", error);
        setMessage(`Erro ao fazer upload de ${file.name}: ${error.message}`);
        setLoading(false);
        return; // Interrompe e informa o erro
      }

      // Obter a URL pública
      const { data: publicURL } = supabase
        .storage
        .from("imoveis")
        .getPublicUrl(data.path);

      uploadedUrls.push(publicURL.publicUrl);
    }

    // 2. Salvar metadados no banco de dados (tabela 'imoveis')
    const tagsArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);

    const { error: dbErr } = await supabase
      .from("imoveis")
      .insert([{
        user_id: user.id,
        title,
        description,
        price: parseFloat(price),
        address,
        tags: tagsArray,
        contact, // Campo 'contact' adicionado conforme o item 17 do txt
        media: uploadedUrls // Campo 'media' (URLs)
      }]);

    if (dbErr) {
      console.error("Erro ao salvar no banco:", dbErr);
      setMessage(`Erro ao salvar dados do imóvel: ${dbErr.message}`);
    } else {
      setMessage("Imóvel cadastrado com sucesso!");
      // Limpar formulário
      setTitle('');
      setDescription('');
      setPrice('');
      setAddress('');
      setTags('');
      setContact('');
      setFiles([]);
    }

    setLoading(false);
  };

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Cadastrar Novo Imóvel</h2>
      
      {message && (
        <div className={`p-3 mb-4 rounded ${message.includes('Erro') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="title">Título</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        
        <div>
          <Label htmlFor="description">Descrição</Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} required />
        </div>

        <div>
          <Label htmlFor="price">Preço</Label>
          <Input id="price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} required />
        </div>

        <div>
          <Label htmlFor="address">Endereço</Label>
          <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required />
        </div>

        <div>
          <Label htmlFor="tags">Tags (separadas por vírgula)</Label>
          <Input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ex: apartamento, 3 quartos, piscina" />
        </div>

        <div>
          <Label htmlFor="contact">Contato</Label>
          <Input id="contact" value={contact} onChange={(e) => setContact(e.target.value)} required />
        </div>

        {/* Componente de Upload (Input type file) */}
        <div>
          <Label htmlFor="media">Mídia (Imagens/Vídeos)</Label>
          <Input 
            id="media" 
            type="file" 
            multiple 
            accept="image/png, image/jpeg, video/mp4, video/webm"
            onChange={handleFileChange} 
            required={files.length === 0}
          />
          <p className="text-sm text-gray-500 mt-1">Tipos: PNG, JPEG, MP4, WebM. Máx: 50MB por arquivo. Limite: 11 arquivos.</p>
        </div>

        {/* Preview de Imagens */}
        {files.length > 0 && (
            <div className="mt-2">
                <h4 className="font-semibold">Arquivos Selecionados ({files.length}):</h4>
                <div className="flex flex-wrap gap-2 mt-1">
                    {files.map((file, index) => (
                        <div key={index} className="text-sm p-1 border rounded">
                            {file.name} ({Math.round(file.size / 1024)} KB)
                        </div>
                    ))}
                </div>
            </div>
        )}

        <Button type="submit" disabled={loading}>
          {loading ? 'Enviando...' : 'Cadastrar Imóvel'}
        </Button>
      </form>
    </div>
  );
}
