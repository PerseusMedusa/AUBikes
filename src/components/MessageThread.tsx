"use client";

import { useActionState } from "react";
import { sendMessage } from "@/app/actions/messages";
import { Textarea, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import type { Message } from "@/lib/supabase/types";

export default function MessageThread({
  bookingId,
  messages,
  currentUserId,
}: {
  bookingId: string;
  messages: Message[];
  currentUserId: string;
}) {
  const sendMessageForBooking = sendMessage.bind(null, bookingId);
  const [state, action, pending] = useActionState(sendMessageForBooking, undefined);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
        {messages.length === 0 ? (
          <p className="text-sm text-gray-500">
            No messages yet. Use this to coordinate pickup and drop-off.
          </p>
        ) : (
          messages.map((message) => {
            const isMine = message.sender_id === currentUserId;
            return (
              <div
                key={message.id}
                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                  isMine
                    ? "self-end bg-teal-600 text-white"
                    : "self-start bg-gray-100 text-gray-900"
                }`}
              >
                {message.body}
              </div>
            );
          })
        )}
      </div>
      <form action={action} className="flex flex-col gap-2">
        <Textarea
          id="body"
          name="body"
          label="Message"
          hideLabel
          placeholder="Send a message..."
          rows={2}
        />
        {state?.error && <FieldError>{state.error}</FieldError>}
        <Button type="submit" size="sm" disabled={pending} className="self-end">
          {pending ? "Sending..." : "Send"}
        </Button>
      </form>
    </div>
  );
}
