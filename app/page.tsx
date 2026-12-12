'use client';
import {useEffect,useRef} from 'react';
import {mount} from '../src/ui';
export default function Page(){const root=useRef<HTMLDivElement>(null);useEffect(()=>{if(root.current)return mount(root.current);},[]);return <div ref={root}><noscript>ResumeLens requires JavaScript to run the review locally.</noscript></div>}
