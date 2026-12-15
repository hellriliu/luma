def f(x,y,p):
    if x>=78 or y>=78 or p>1:
        return p==1
    if x>y:
        return f(x+1, y,p)or f(x+2,y,p)or f(x+3,y,p)or f(x,y*2,p)
    elif x<y:
        return f(x,y+1,p)or f(x,y+2,p)or f(x,y+3,p)or f(x*2,y,p)
    elif x==y:
        return f(x+1, y,p)or f(x+2,y,p)or f(x+3,y,p)or \
            f(x,y+1,p)or f(x,y+2,p)or f(x,y+3,p)

print([x+y for x in range(1,50) for y in range(1,50) if f(x,y,0) ])
