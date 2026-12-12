import { Hero } from '@/components/hero/Hero';
import { PageTransition } from '@/components/PageTransition';
import { Manifesto } from '@/components/sections/Manifesto';
import { SharedState } from '@/components/sections/SharedState';
import { Redirect } from '@/components/sections/Redirect';
import { Handoff } from '@/components/sections/Handoff';
import { Presence } from '@/components/sections/Presence';
import { Budgets } from '@/components/sections/Budgets';
import { Browser } from '@/components/sections/Browser';
import { Table } from '@/components/sections/Table';

export default function Home() {
  return (
    <PageTransition>
      <Hero />
      <Manifesto />
      <SharedState />
      <Redirect />
      <Handoff />
      <Presence />
      <Budgets />
      <Browser />
      <Table />
    </PageTransition>
  );
}
