import { useCallback, useState } from 'react';
import type { TrustedContact } from '../types/sanjog';
import { validatePhoneNumber } from '../utils/externalHandoffs';

export interface AddTrustedContactInput {
  name: string;
  relationBn: string;
  relationEn: string;
  phoneInput: string;
  consentAccepted: boolean;
}

export interface AddTrustedContactResult {
  ok: boolean;
  contact?: TrustedContact;
  errorBn?: string;
  errorEn?: string;
}

/**
 * Trusted Circle (আমার আপনজন) — Session-only in-memory storage.
 *
 * Security & privacy choice for Round 2:
 * Personal family phone numbers are intentionally kept ONLY in React session memory
 * (cleared automatically when the tab closes or refreshes) rather than written to
 * unencrypted localStorage or transmitted to any server.
 */
export function useTrustedCircle() {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);

  const addContact = useCallback((input: AddTrustedContactInput): AddTrustedContactResult => {
    const cleanName = input.name.trim();
    if (!input.consentAccepted) {
      return {
        ok: false,
        errorBn: 'যোগাযোগের তথ্য যোগ করার আগে আপনার সম্মতি (চেকবক্স) দিন।',
        errorEn: 'Please tick the consent box before adding a trusted contact.',
      };
    }

    if (cleanName.length < 2) {
      return {
        ok: false,
        errorBn: 'অনুগ্রহ করে আপনজনের নাম লিখুন (কমপক্ষে ২টি অক্ষর)।',
        errorEn: 'Please enter the contact name (at least 2 characters).',
      };
    }

    const validation = validatePhoneNumber(input.phoneInput);
    if (!validation.valid || !validation.e164Digits || !validation.displayPhone) {
      return {
        ok: false,
        errorBn: validation.errorBn ?? 'ভুল ফোন নম্বর।',
        errorEn: validation.errorEn ?? 'Invalid phone number.',
      };
    }

    const newContact: TrustedContact = {
      id: `tc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      relationBn: input.relationBn.trim() || 'পরিবার / আপনজন',
      relationEn: input.relationEn.trim() || 'Family / Caregiver',
      rawInputPhone: input.phoneInput.trim(),
      e164Digits: validation.e164Digits,
      displayPhone: validation.displayPhone,
      addedAt: new Date().toISOString(),
    };

    setContacts((prev) => [newContact, ...prev]);
    return { ok: true, contact: newContact };
  }, []);

  const editContact = useCallback(
    (contactId: string, input: AddTrustedContactInput): AddTrustedContactResult => {
      const cleanName = input.name.trim();
      if (!input.consentAccepted) {
        return {
          ok: false,
          errorBn: 'তথ্য সংরক্ষণের আগে আপনার সম্মতি (চেকবক্স) দিন।',
          errorEn: 'Please tick the consent box before saving changes.',
        };
      }
      if (cleanName.length < 2) {
        return {
          ok: false,
          errorBn: 'অনুগ্রহ করে আপনজনের নাম লিখুন (কমপক্ষে ২টি অক্ষর)।',
          errorEn: 'Please enter the contact name (at least 2 characters).',
        };
      }
      const validation = validatePhoneNumber(input.phoneInput);
      if (!validation.valid || !validation.e164Digits || !validation.displayPhone) {
        return {
          ok: false,
          errorBn: validation.errorBn ?? 'ভুল ফোন নম্বর।',
          errorEn: validation.errorEn ?? 'Invalid phone number.',
        };
      }
      let updatedContact: TrustedContact | undefined;
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id !== contactId) return c;
          updatedContact = {
            ...c,
            name: cleanName,
            relationBn: input.relationBn.trim() || c.relationBn,
            relationEn: input.relationEn.trim() || c.relationEn,
            rawInputPhone: input.phoneInput.trim(),
            e164Digits: validation.e164Digits!,
            displayPhone: validation.displayPhone!,
          };
          return updatedContact;
        }),
      );
      return { ok: true, contact: updatedContact };
    },
    [],
  );

  const removeContact = useCallback((contactId: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== contactId));
  }, []);

  const clearAllContacts = useCallback(() => {
    setContacts([]);
  }, []);

  return {
    contacts,
    addContact,
    editContact,
    removeContact,
    clearAllContacts,
  };
}
