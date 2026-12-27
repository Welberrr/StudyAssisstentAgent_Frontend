import { Component, ElementRef, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatButton } from '@angular/material/button';
import { MatFormField } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { marked } from 'marked';
import { ChatService } from '../../http.services/chat.service';
import { ChatMessage } from '../../models/chat-message.model';
import { DatePipe } from '@angular/common';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';

@Component({
  imports: [
    FormsModule,
    MatButton,
    MatFormField,
    MatIcon,
    MatInput,
    MatProgressSpinner,
    DatePipe,
    CdkTextareaAutosize
  ],
  selector: 'app-chat',
  styleUrl: './chat.component.scss',
  templateUrl: './chat.component.html',
})
export class Chat {
  private chatService = inject(ChatService);
  private sanitizer = inject(DomSanitizer);

  messages = signal<ChatMessage[]>([]);
  isLoading = signal(false);
  userInput = signal('');

  messagesContainer = viewChild<ElementRef<HTMLElement>>('messagesContainer');

  constructor() {
    afterRenderEffect(() => {
      this.messages();
      this.isLoading();

      const container = this.messagesContainer()?.nativeElement;
      if (container) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'smooth',
        });
      }
    });
  }

  renderMarkdown(content: string): SafeHtml {
    const html = marked.parse(content, { async: false, breaks: true }) as string;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  sendMessage() {
    const text = this.userInput().trim();

    if (!text || this.isLoading()) {
      return;
    }

    this.messages.update((list) => [
      ...list,
      { role: 'user', content: text, timestamp: new Date() },
    ]);

    this.userInput.set('');
    this.isLoading.set(true);

    this.chatService.sendMessage(text).subscribe({
      next: (res) => {
        this.messages.update((list) => [
          ...list,
          { role: 'assistant', content: res.reply, timestamp: new Date() },
        ]);
        this.isLoading.set(false);
      },
      error: () => {
        this.messages.update((list) => [
          ...list,
          {
            role: 'assistant',
            content: 'Erro ao conectar com o Tutor. Verifique se o n8n está ativo.',
            timestamp: new Date(),
          },
        ]);
        this.isLoading.set(false);
      },
    });
  }

  onKeyDown(event: KeyboardEvent){
    if (event.key ===  'Enter' && !event.shiftKey){
      event.preventDefault()
      this.sendMessage()
    }
  }
}