import React, { useState } from 'react';
import { UserCheck, PhoneCall, Plus, Calendar, Tag, CheckCircle2 } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { LeadStatus } from '../../types';

export const CrmView: React.FC<{ onOpenCreateCustomer?: () => void }> = () => {
  const leads = ERPStore.getLeads();

  const stages: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-purple-600" />
            CRM Lead Management Pipeline
          </h2>
          <p className="text-xs text-slate-500">
            Track customer inquiries, mobile phone quotes, follow-ups & lead conversions
          </p>
        </div>

        <button
          onClick={() => {
            ERPStore.addLead({
              name: 'Kazi Farhan',
              phone: '+880 1788-999888',
              email: 'farhan@gmail.com',
              source: 'Facebook',
              status: 'New',
              notes: 'Interested in iPhone 16 Pro Max',
              estimatedValue: 185000,
              assignedTo: 'Shoyaiv'
            });
            alert('New Lead Added to Pipeline!');
          }}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-500/20"
        >
          <Plus className="w-4 h-4" /> Add New Lead
        </button>
      </div>

      {/* Kanban Pipeline Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stages.map(stg => {
          const stageLeads = leads.filter(l => l.status === stg);
          return (
            <div key={stg} className="bg-slate-100/70 p-3 rounded-2xl border border-slate-200/80 min-h-[350px]">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-3">
                <span className="text-[11px] font-extrabold uppercase text-slate-700">
                  {stg}
                </span>
                <span className="w-5 h-5 bg-white text-slate-700 rounded-full text-[10px] font-bold flex items-center justify-center border border-slate-200">
                  {stageLeads.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {stageLeads.map(lead => (
                  <div
                    key={lead.id}
                    className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs hover:shadow-md transition-all text-xs"
                  >
                    <p className="font-bold text-slate-900">{lead.name}</p>
                    <p className="text-slate-500 text-[11px] font-mono mt-0.5">{lead.phone}</p>
                    
                    <div className="mt-2 p-1.5 bg-purple-50 rounded border border-purple-100">
                      <span className="text-[10px] font-semibold text-purple-900 block">
                        Source: {lead.source}
                      </span>
                      <span className="text-[10px] font-extrabold text-purple-700">
                        ৳ {lead.estimatedValue.toLocaleString()}
                      </span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Assigned: {lead.assignedTo}</span>
                      <span>{lead.lastFollowUp || lead.createdAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

