'use client';

import { useState, useEffect } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { customerProfileSchema, type CustomerProfileInput, allergyOptions, fitnessGoalOptions } from '@/lib/validation';

export default function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<CustomerProfileInput>({
    resolver: zodResolver(customerProfileSchema) as Resolver<CustomerProfileInput>,
    defaultValues: { hasAllergies: false, allergies: [], hasTrainer: false },
  });

  const hasAllergies = watch('hasAllergies');
  const hasTrainer = watch('hasTrainer');
  const selectedAllergies = watch('allergies');

  useEffect(() => {
    fetch('/api/admin/profile').then(r => r.json()).then(res => {
      if (res.success && res.data) {
        reset({
          name: res.data.name || '',
          phone: res.data.phone || '',
          age: res.data.age || undefined,
          hasAllergies: res.data.hasAllergies || false,
          allergies: res.data.allergies || [],
          customAllergies: res.data.customAllergies || '',
          fitnessGoal: res.data.fitnessGoal || '',
          hasTrainer: res.data.hasTrainer || false,
          trainerName: res.data.trainerName || '',
          dietPlanDetails: res.data.dietPlanDetails || '',
        });
      }
      setLoading(false);
    });
  }, [reset]);

  const toggleAllergy = (allergy: string) => {
    const current = selectedAllergies || [];
    if (current.includes(allergy)) {
      setValue('allergies', current.filter(a => a !== allergy));
    } else {
      setValue('allergies', [...current, allergy]);
    }
  };

  const onSubmit = async (data: CustomerProfileInput) => {
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) setMessage('Profile saved successfully!');
      else setMessage(result.error || 'Failed to save profile');
    } catch {
      setMessage('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-20 text-center text-muted">Loading profile...</div>;

  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">My Profile</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Card>
            <h2 className="text-sm font-semibold text-primary mb-4">Personal Information</h2>
            <div className="space-y-3">
              <Input label="Full Name" {...register('name')} error={errors.name?.message} />
              <Input label="Phone Number" {...register('phone')} error={errors.phone?.message} />
              <Input label="Age" type="number" {...register('age')} error={errors.age?.message} />
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-primary mb-4">Food Allergies</h2>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...register('hasAllergies')} className="accent-accent" />
              I have food allergies
            </label>
            {hasAllergies && (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {allergyOptions.map(allergy => (
                    <button key={allergy} type="button" onClick={() => toggleAllergy(allergy)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                        selectedAllergies?.includes(allergy)
                          ? 'bg-accent text-white border-accent'
                          : 'bg-cream text-body border-border hover:border-accent'
                      }`}
                    >{allergy}</button>
                  ))}
                </div>
                <Input label="Other allergies" placeholder="Describe any other allergies" {...register('customAllergies')} />
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-primary mb-4">Fitness Goals</h2>
            <div className="space-y-2">
              {fitnessGoalOptions.map(goal => (
                <label key={goal} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="radio" value={goal} {...register('fitnessGoal')} className="accent-accent" />
                  {goal}
                </label>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-primary mb-4">Trainer Information</h2>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...register('hasTrainer')} className="accent-accent" />
              I currently have a trainer
            </label>
            {hasTrainer && (
              <div className="mt-3 space-y-3">
                <Input label="Trainer Name" {...register('trainerName')} />
                <Textarea label="Diet Plan Details" {...register('dietPlanDetails')} placeholder="Share any diet plan details your trainer has provided" />
              </div>
            )}
          </Card>

          {message && (
            <div className={`p-3 rounded-md text-sm ${message.includes('success') ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
              {message}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" loading={saving}>Save Profile</Button>
        </form>
      </div>
    </div>
  );
}
